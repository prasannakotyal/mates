#!/usr/bin/env python3
"""Build the static mate archive from public Chess.com games and local PGNs."""

from __future__ import annotations

import argparse
import io
import json
import time
import urllib.request
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import chess
import chess.pgn


USER_AGENT = "checkmates/1.0 (+https://prasannakotyal.com/checkmates/)"
CHESS_COM_ACCOUNTS = ("yamaguru", "pksike")
LICHESS_ACCOUNTS = ("epictrash", "kotyalprasanna")
PIECE_VALUES = {
    chess.PAWN: 1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
    chess.KING: 0,
}
PIECE_NAMES = {
    chess.PAWN: "pawn",
    chess.KNIGHT: "knight",
    chess.BISHOP: "bishop",
    chess.ROOK: "rook",
    chess.QUEEN: "queen",
    chess.KING: "king",
}

RANKING_ONLY = ("materialBefore", "checkingMoves", "matingPiece")


@dataclass(frozen=True)
class SourceGame:
    platform: str
    account: str
    url: str
    time_class: str
    pgn: str


def fetch_json(url: str) -> dict[str, Any]:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=45) as response:
        return json.load(response)


def fetch_chess_com(account: str, cache_dir: Path) -> Iterable[SourceGame]:
    archives_url = f"https://api.chess.com/pub/player/{account}/games/archives"
    archive_urls = fetch_json(archives_url)["archives"]
    account_dir = cache_dir / account
    account_dir.mkdir(parents=True, exist_ok=True)

    for archive_url in archive_urls:
        month = "-".join(archive_url.rsplit("/", 2)[-2:])
        cache_file = account_dir / f"{month}.json"
        is_latest_month = archive_url == archive_urls[-1]
        if cache_file.exists() and not is_latest_month:
            payload = json.loads(cache_file.read_text())
        else:
            payload = fetch_json(archive_url)
            cache_file.write_text(json.dumps(payload))
            time.sleep(0.15)

        for game in payload["games"]:
            if game["rules"] != "chess":
                continue
            yield SourceGame(
                platform="Chess.com",
                account=account,
                url=game["url"],
                time_class=game["time_class"],
                pgn=game["pgn"],
            )


def read_local_pgns(pgn_dir: Path) -> Iterable[SourceGame]:
    for account in LICHESS_ACCOUNTS:
        path = pgn_dir / f"{account}.pgn"
        if not path.exists():
            continue

        stream = io.StringIO(path.read_text())
        while game := chess.pgn.read_game(stream):
            yield SourceGame(
                platform="Lichess",
                account=account,
                url=game.headers.get("Site", "https://lichess.org"),
                time_class=game.headers.get("Speed", "unknown").lower(),
                pgn=str(game),
            )


def material(board: chess.Board, color: chess.Color) -> int:
    return sum(
        len(board.pieces(piece_type, color)) * value
        for piece_type, value in PIECE_VALUES.items()
    )


def material_balance(board: chess.Board, color: chess.Color) -> int:
    return material(board, color) - material(board, not color)


def sequence_start_index(ply_count: int) -> int:
    """Start at the first ply of the final five move numbers."""
    final_move_number = (ply_count + 1) // 2
    first_move_number = max(1, final_move_number - 4)
    return (first_move_number - 1) * 2


def parse_date(headers: chess.pgn.Headers) -> str:
    date = headers.get("UTCDate", headers.get("Date", "????.??.??"))
    return date.replace(".", "-")


def start_clock(time_control: str) -> int | None:
    """Seconds each side starts with. Daily games ("1/86400") have no clock."""
    base = time_control.split("+")[0]
    return int(base) if base.isdigit() else None


def replay_frames(
    nodes: list[chess.pgn.ChildNode], start_index: int, time_control: str
) -> list[dict[str, Any]]:
    """One frame per position: the board, the move that led to it, and both clocks."""
    clocks = dict.fromkeys(("white", "black"), start_clock(time_control))

    def record_clock(node: chess.pgn.ChildNode) -> None:
        clock = node.clock()
        mover = "black" if node.turn() else "white"
        clocks[mover] = None if clock is None else int(clock)

    for node in nodes[:start_index]:
        record_clock(node)

    def frame(board: chess.Board, move: dict[str, Any] | None) -> dict[str, Any]:
        has_clocks = None not in clocks.values()
        return {
            "fen": board.board_fen(),
            "move": move,
            "clocks": dict(clocks) if has_clocks else None,
        }

    frames = [frame(nodes[start_index].parent.board(), None)]
    for node in nodes[start_index:]:
        record_clock(node)
        board = node.board()
        move = {
            "san": node.san(),
            "from": chess.square_name(node.move.from_square),
            "to": chess.square_name(node.move.to_square),
            "color": "black" if board.turn else "white",
        }
        frames.append(frame(board, move))
    return frames


def is_smothered_mate(board: chess.Board, winner: chess.Color, mating_piece: int) -> bool:
    if mating_piece != chess.KNIGHT:
        return False
    king_square = board.king(not winner)
    assert king_square is not None
    for square in chess.SquareSet(chess.BB_KING_ATTACKS[king_square]):
        piece = board.piece_at(square)
        if piece is None or piece.color == winner:
            return False
    return True


def mate_record(source: SourceGame) -> dict[str, Any] | None:
    game = chess.pgn.read_game(io.StringIO(source.pgn))
    assert game is not None
    headers = game.headers
    white_name = headers.get("White", "")
    black_name = headers.get("Black", "")
    account = source.account.lower()
    if white_name.lower() == account:
        winner = chess.WHITE
        opponent = black_name
        account_rating = headers.get("WhiteElo", "?")
        opponent_rating = headers.get("BlackElo", "?")
    elif black_name.lower() == account:
        winner = chess.BLACK
        opponent = white_name
        account_rating = headers.get("BlackElo", "?")
        opponent_rating = headers.get("WhiteElo", "?")
    else:
        return None

    nodes = list(game.mainline())
    all_moves = [node.move for node in nodes]
    board = game.board()
    for move in all_moves:
        board.push(move)
    if not board.is_checkmate() or board.turn == winner:
        return None

    start_index = sequence_start_index(len(all_moves))
    sequence = all_moves[start_index:]
    start_board = game.board()
    for move in all_moves[:start_index]:
        start_board.push(move)
    initial_balance = material_balance(start_board, winner)
    queen_count_before = len(start_board.pieces(chess.QUEEN, winner))

    final_board = board
    final_move = sequence[-1]
    final_piece = final_board.piece_at(final_move.to_square)
    assert final_piece is not None
    mating_piece = final_piece.piece_type
    king_square = final_board.king(not winner)
    assert king_square is not None

    winner_label = "white" if winner else "black"
    checking_moves = sum(
        node.board().is_check() for node in nodes[start_index:] if node.turn() != winner
    )
    queen_sacrifice = len(final_board.pieces(chess.QUEEN, winner)) < queen_count_before
    underpromotion = any(
        move.promotion is not None and move.promotion != chess.QUEEN for move in sequence
    )
    smothered = is_smothered_mate(final_board, winner, mating_piece)
    double_check = len(final_board.attackers(winner, king_square)) > 1

    motifs = []
    if queen_sacrifice:
        motifs.append("queen sacrifice")
    if underpromotion:
        motifs.append("underpromotion")
    if smothered:
        motifs.append("smothered mate")
    if double_check:
        motifs.append("double check")
    if initial_balance < 0:
        motifs.append("mate from behind")
    if mating_piece == chess.PAWN:
        motifs.append("pawn mate")
    elif mating_piece == chess.KNIGHT and not smothered:
        motifs.append("knight mate")

    game_id = source.url.rstrip("/").rsplit("/", 1)[-1]
    return {
        "id": f"{source.platform.lower().replace('.', '')}-{game_id}",
        "account": source.account,
        "url": source.url,
        "date": parse_date(headers),
        "timeClass": source.time_class,
        "orientation": winner_label,
        "opponent": opponent,
        "accountRating": int(account_rating) if account_rating.isdigit() else None,
        "opponentRating": int(opponent_rating) if opponent_rating.isdigit() else None,
        "startMove": start_index // 2 + 1,
        "motifs": motifs,
        "frames": replay_frames(nodes, start_index, headers.get("TimeControl", "?")),
        # Used for ranking, then left out of the published file.
        "materialBefore": initial_balance,
        "checkingMoves": checking_moves,
        "matingPiece": PIECE_NAMES[mating_piece],
    }


def ranking_key(mate: dict[str, Any]) -> tuple:
    motifs = set(mate["motifs"])
    rarity = {
        "pawn": 0,
        "knight": 1,
        "bishop": 2,
        "rook": 3,
        "queen": 4,
        "king": 5,
    }
    return (
        "queen sacrifice" not in motifs,
        "underpromotion" not in motifs,
        "smothered mate" not in motifs,
        mate["materialBefore"],
        -mate["checkingMoves"],
        rarity[mate["matingPiece"]],
        -(mate["opponentRating"] or 0),
        mate["date"],
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache-dir", type=Path, default=Path("/tmp/mates-cache"))
    parser.add_argument("--pgn-dir", type=Path, default=Path("data/lichess"))
    parser.add_argument("--output", type=Path, default=Path("src/data/mates.json"))
    args = parser.parse_args()

    sources: list[SourceGame] = []
    for account in CHESS_COM_ACCOUNTS:
        sources.extend(fetch_chess_com(account, args.cache_dir))
    sources.extend(read_local_pgns(args.pgn_dir))

    mates = [mate for source in sources if (mate := mate_record(source)) is not None]
    mates.sort(key=ranking_key)
    for mate in mates:
        for key in RANKING_ONLY:
            del mate[key]
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(mates, separators=(",", ":")))
    print(f"{len(mates)} mates from {len(sources)} games")


if __name__ == "__main__":
    main()
