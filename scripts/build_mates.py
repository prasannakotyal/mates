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
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import chess
import chess.pgn


USER_AGENT = "mates/0.1 (+https://prasannakotyal.com/mates/)"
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


def piece_frames(board: chess.Board, moves: list[chess.Move]) -> tuple[list[dict], list[dict]]:
    ids: dict[chess.Square, str] = {}
    counters: dict[str, int] = {}
    for square, piece in board.piece_map().items():
        prefix = f"{'w' if piece.color else 'b'}{piece.symbol().lower()}"
        counters[prefix] = counters.get(prefix, 0) + 1
        ids[square] = f"{prefix}{counters[prefix]}"

    def snapshot(move: dict[str, Any] | None) -> dict[str, Any]:
        pieces = []
        for square, piece in board.piece_map().items():
            pieces.append(
                {
                    "id": ids[square],
                    "color": "white" if piece.color else "black",
                    "type": PIECE_NAMES[piece.piece_type],
                    "square": chess.square_name(square),
                }
            )
        return {"pieces": pieces, "move": move}

    frames = [snapshot(None)]
    move_details = []
    for move in moves:
        moving_piece = board.piece_at(move.from_square)
        assert moving_piece is not None
        san = board.san(move)
        is_capture = board.is_capture(move)
        captured_piece = board.piece_at(move.to_square)
        captured_value = PIECE_VALUES[captured_piece.piece_type] if captured_piece else 0

        moving_id = ids.pop(move.from_square)
        if board.is_en_passant(move):
            captured_square = move.to_square - 8 if moving_piece.color else move.to_square + 8
            ids.pop(captured_square)
            captured_value = PIECE_VALUES[chess.PAWN]
        elif is_capture:
            ids.pop(move.to_square)

        if board.is_castling(move):
            rank = chess.square_rank(move.from_square)
            rook_from = chess.square(7 if chess.square_file(move.to_square) == 6 else 0, rank)
            rook_to = chess.square(5 if chess.square_file(move.to_square) == 6 else 3, rank)
            ids[rook_to] = ids.pop(rook_from)

        move_detail = {
            "uci": move.uci(),
            "san": san,
            "from": chess.square_name(move.from_square),
            "to": chess.square_name(move.to_square),
            "color": "white" if moving_piece.color else "black",
            "piece": PIECE_NAMES[move.promotion or moving_piece.piece_type],
            "capture": captured_value,
            "check": board.gives_check(move),
            "mate": False,
        }
        board.push(move)
        move_detail["mate"] = board.is_checkmate()
        ids[move.to_square] = moving_id
        move_details.append(move_detail)
        frames.append(snapshot(move_detail))

    return frames, move_details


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

    all_moves = list(game.mainline_moves())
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

    animation_board = start_board.copy()
    frames, move_details = piece_frames(animation_board, sequence)
    final_board = animation_board
    assert final_board.is_checkmate()
    final_move = sequence[-1]
    final_piece = final_board.piece_at(final_move.to_square)
    assert final_piece is not None
    mating_piece = final_piece.piece_type
    king_square = final_board.king(not winner)
    assert king_square is not None

    winner_label = "white" if winner else "black"
    winner_moves = [move for move in move_details if move["color"] == winner_label]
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
        "platform": source.platform,
        "account": source.account,
        "url": source.url,
        "date": parse_date(headers),
        "timeClass": source.time_class,
        "timeControl": headers.get("TimeControl", "?"),
        "orientation": winner_label,
        "opponent": opponent,
        "accountRating": int(account_rating) if account_rating.isdigit() else None,
        "opponentRating": int(opponent_rating) if opponent_rating.isdigit() else None,
        "moveCount": (len(all_moves) + 1) // 2,
        "startMove": start_index // 2 + 1,
        "materialBefore": initial_balance,
        "checkingMoves": sum(move["check"] for move in winner_moves),
        "matingPiece": PIECE_NAMES[mating_piece],
        "motifs": motifs,
        "notation": [move["san"] for move in move_details],
        "frames": frames,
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
    accounts = {
        account: sum(mate["account"] == account for mate in mates)
        for account in (*CHESS_COM_ACCOUNTS, *LICHESS_ACCOUNTS)
    }
    payload = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "sourceGames": len(sources),
        "mateCount": len(mates),
        "accounts": accounts,
        "ranking": [
            "queen sacrifice",
            "underpromotion",
            "smothered mate",
            "material deficit before the final five move numbers",
            "checking moves in the sequence",
            "uncommon mating piece",
            "opponent rating",
        ],
        "mates": mates,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, separators=(",", ":")))
    print(json.dumps({key: payload[key] for key in ("sourceGames", "mateCount", "accounts")}, indent=2))


if __name__ == "__main__":
    main()
