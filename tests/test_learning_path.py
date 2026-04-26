"""
Tests for the Learning Path module.
Tests topological sort, personalized path generation, and edge cases.
"""
import pytest
from app.learning.learning_path import get_topological_sort, generate_personalized_path


class TestTopologicalSort:
    """Tests for prerequisite-based topic ordering."""

    def test_linear_chain(self):
        """A -> B -> C should produce [A, B, C]."""
        topics = [
            {"name": "A", "prerequisites": []},
            {"name": "B", "prerequisites": ["A"]},
            {"name": "C", "prerequisites": ["B"]},
        ]
        result = get_topological_sort(topics)
        assert result == ["A", "B", "C"]

    def test_independent_topics(self):
        """Topics with no prerequisites can appear in any order."""
        topics = [
            {"name": "X", "prerequisites": []},
            {"name": "Y", "prerequisites": []},
            {"name": "Z", "prerequisites": []},
        ]
        result = get_topological_sort(topics)
        assert set(result) == {"X", "Y", "Z"}
        assert len(result) == 3

    def test_diamond_dependency(self):
        """A -> B, A -> C, B+C -> D."""
        topics = [
            {"name": "A", "prerequisites": []},
            {"name": "B", "prerequisites": ["A"]},
            {"name": "C", "prerequisites": ["A"]},
            {"name": "D", "prerequisites": ["B", "C"]},
        ]
        result = get_topological_sort(topics)
        assert result.index("A") < result.index("B")
        assert result.index("A") < result.index("C")
        assert result.index("B") < result.index("D")
        assert result.index("C") < result.index("D")

    def test_single_topic(self):
        topics = [{"name": "Solo", "prerequisites": []}]
        result = get_topological_sort(topics)
        assert result == ["Solo"]

    def test_empty_list(self):
        result = get_topological_sort([])
        assert result == []

    def test_cycle_detection(self):
        """Cyclic dependencies should raise ValueError."""
        topics = [
            {"name": "A", "prerequisites": ["B"]},
            {"name": "B", "prerequisites": ["A"]},
        ]
        with pytest.raises(ValueError, match="Cycle detected"):
            get_topological_sort(topics)


class TestGeneratePersonalizedPath:
    """Tests for generate_personalized_path."""

    def test_returns_all_topics(self):
        topics = [
            {"name": "Physics", "prerequisites": [], "description": "Intro Physics"},
            {"name": "Chemistry", "prerequisites": [], "description": "Intro Chem"},
        ]
        mastery = {"Physics": 0.3, "Chemistry": 0.8}
        path = generate_personalized_path(topics, mastery)
        assert len(path) == 2
        names = [e["name"] for e in path]
        assert "Physics" in names
        assert "Chemistry" in names

    def test_mastered_topics_labeled(self):
        topics = [{"name": "Math", "prerequisites": [], "description": "Calculus"}]
        mastery = {"Math": 0.9}
        path = generate_personalized_path(topics, mastery, threshold=0.8)
        assert path[0]["status"] == "mastered"

    def test_in_progress_topics_labeled(self):
        topics = [{"name": "Bio", "prerequisites": [], "description": "Biology"}]
        mastery = {"Bio": 0.4}
        path = generate_personalized_path(topics, mastery)
        assert path[0]["status"] == "in-progress"

    def test_not_started_topics_labeled(self):
        topics = [{"name": "Art", "prerequisites": [], "description": "Art History"}]
        mastery = {}
        path = generate_personalized_path(topics, mastery)
        assert path[0]["status"] == "not-started"
        assert path[0]["score"] == 0.0

    def test_custom_threshold(self):
        topics = [{"name": "X", "prerequisites": [], "description": ""}]
        mastery = {"X": 0.6}
        # With threshold=0.5, score 0.6 should be mastered
        path = generate_personalized_path(topics, mastery, threshold=0.5)
        assert path[0]["status"] == "mastered"

    def test_preserves_prerequisite_order(self):
        topics = [
            {"name": "Algebra", "prerequisites": [], "description": ""},
            {"name": "Calculus", "prerequisites": ["Algebra"], "description": ""},
        ]
        mastery = {"Algebra": 0.3, "Calculus": 0.1}
        path = generate_personalized_path(topics, mastery)
        names = [e["name"] for e in path]
        assert names.index("Algebra") < names.index("Calculus")

    def test_path_entries_have_all_fields(self):
        topics = [{"name": "T", "prerequisites": [], "description": "Test", "bloom_level": 3}]
        mastery = {"T": 0.5}
        path = generate_personalized_path(topics, mastery)
        entry = path[0]
        assert "name" in entry
        assert "status" in entry
        assert "score" in entry
        assert "description" in entry
        assert "bloom_level" in entry
        assert entry["bloom_level"] == 3
