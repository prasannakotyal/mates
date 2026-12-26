import unittest

from build_mates import SourceGame, mate_record, sequence_start_index


class SequenceWindowTests(unittest.TestCase):
    def test_ten_plies_cover_five_complete_move_numbers(self) -> None:
        self.assertEqual(sequence_start_index(80), 70)

    def test_white_mate_uses_nine_plies_across_five_move_numbers(self) -> None:
        self.assertEqual(sequence_start_index(79), 70)

    def test_short_games_start_at_the_initial_position(self) -> None:
        self.assertEqual(sequence_start_index(6), 0)


class MateRecordTests(unittest.TestCase):
    def test_keeps_a_real_board_mate_for_the_account(self) -> None:
        source = SourceGame(
            platform="Chess.com",
            account="yamaguru",
            url="https://www.chess.com/game/live/example",
            time_class="blitz",
            pgn='''[Event "Test"]
[Site "Chess.com"]
[Date "2026.08.22"]
[White "opponent"]
[Black "yamaguru"]
[Result "0-1"]

1. f3 e5 2. g4 Qh4# 0-1''',
        )

        mate = mate_record(source)

        self.assertIsNotNone(mate)
        assert mate is not None
        self.assertEqual(mate["opponent"], "opponent")
        self.assertEqual(mate["matingPiece"], "queen")
        moves = [frame["move"]["san"] for frame in mate["frames"][1:]]
        self.assertEqual(moves, ["f3", "e5", "g4", "Qh4#"])
        self.assertEqual(
            mate["frames"][-1]["fen"], "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR"
        )
        self.assertIsNone(mate["frames"][0]["clocks"])

    def test_uses_the_recorded_clocks(self) -> None:
        source = SourceGame(
            platform="Chess.com",
            account="yamaguru",
            url="https://www.chess.com/game/live/example",
            time_class="blitz",
            pgn='''[White "opponent"]
[Black "yamaguru"]
[TimeControl "180+2"]
[Result "0-1"]

1. f3 {[%clk 0:02:58.9]} e5 {[%clk 0:03:01]} 2. g4 {[%clk 0:02:50]} Qh4# {[%clk 0:03:00.5]} 0-1''',
        )

        mate = mate_record(source)

        assert mate is not None
        clocks = [frame["clocks"] for frame in mate["frames"]]
        self.assertEqual(clocks[0], {"white": 180, "black": 180})
        self.assertEqual(clocks[1], {"white": 178, "black": 180})
        self.assertEqual(clocks[-1], {"white": 170, "black": 180})

    def test_rejects_a_resignation_position(self) -> None:
        source = SourceGame(
            platform="Chess.com",
            account="yamaguru",
            url="https://www.chess.com/game/live/example",
            time_class="blitz",
            pgn='''[Event "Test"]
[Site "Chess.com"]
[Date "2026.08.22"]
[White "yamaguru"]
[Black "opponent"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0''',
        )

        self.assertIsNone(mate_record(source))


if __name__ == "__main__":
    unittest.main()
