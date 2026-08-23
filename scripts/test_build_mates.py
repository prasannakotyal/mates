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
        self.assertEqual(mate["notation"], ["f3", "e5", "g4", "Qh4#"])
        self.assertTrue(mate["frames"][-1]["move"]["mate"])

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
