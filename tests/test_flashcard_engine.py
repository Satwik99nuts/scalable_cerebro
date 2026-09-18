"""
Tests for the FSRS Flashcard Engine.
Tests card initialization, review scheduling, and due-date checking.
"""
import pytest
from datetime import datetime, timezone, timedelta
from fsrs import Card, Rating
from app.learning.flashcard_engine import (
    initialize_fsrs_card,
    review_flashcard,
    is_due,
)


class TestInitializeFSRSCard:
    """Tests for creating a brand-new FSRS card."""

    def test_returns_card_instance(self):
        card = initialize_fsrs_card()
        assert isinstance(card, Card)

    def test_new_card_is_due_immediately(self):
        card = initialize_fsrs_card()
        assert is_due(card)


class TestReviewFlashcard:
    """Tests for reviewing a flashcard with different ratings."""

    def test_review_with_good_rating(self):
        card = initialize_fsrs_card()
        updated = review_flashcard(card, "good")
        assert isinstance(updated, Card)
        assert updated.last_review is not None
        assert updated.stability is not None

    def test_review_with_easy_rating(self):
        card = initialize_fsrs_card()
        updated = review_flashcard(card, "easy")
        assert isinstance(updated, Card)
        assert updated.last_review is not None
        assert updated.stability is not None

    def test_review_with_hard_rating(self):
        card = initialize_fsrs_card()
        updated = review_flashcard(card, "hard")
        assert isinstance(updated, Card)
        assert updated.last_review is not None

    def test_review_with_again_rating(self):
        card = initialize_fsrs_card()
        updated = review_flashcard(card, "again")
        assert isinstance(updated, Card)
        assert updated.last_review is not None

    def test_review_defaults_to_good_on_unknown_rating(self):
        card = initialize_fsrs_card()
        updated = review_flashcard(card, "unknown_rating")
        assert isinstance(updated, Card)
        assert updated.last_review is not None

    def test_case_insensitive_rating(self):
        card = initialize_fsrs_card()
        updated = review_flashcard(card, "GOOD")
        assert isinstance(updated, Card)
        assert updated.last_review is not None

    def test_multiple_reviews_update_card(self):
        card = initialize_fsrs_card()
        card = review_flashcard(card, "good")
        first_review = card.last_review
        card = review_flashcard(card, "good")
        assert card.last_review is not None

    def test_stability_increases_with_good_reviews(self):
        card = initialize_fsrs_card()
        initial_stability = card.stability or 0.0
        card = review_flashcard(card, "good")
        assert card.stability is not None
        assert card.stability > initial_stability


class TestIsDue:
    """Tests for the due-date checker."""

    def test_new_card_is_due(self):
        card = initialize_fsrs_card()
        assert is_due(card) is True

    def test_card_due_in_future_is_not_due(self):
        card = initialize_fsrs_card()
        # Review with "easy" to push the due date far into the future
        card = review_flashcard(card, "easy")
        assert is_due(card) is False

    def test_card_with_past_due_date_is_due(self):
        card = initialize_fsrs_card()
        card.due = datetime.now(timezone.utc) - timedelta(days=1)
        assert is_due(card) is True

    def test_custom_now_parameter(self):
        card = initialize_fsrs_card()
        future = datetime.now(timezone.utc) + timedelta(days=365)
        # Any card should be due if "now" is far in the future
        assert is_due(card, now=future) is True
