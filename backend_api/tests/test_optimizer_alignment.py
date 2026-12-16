"""Regression tests for the Fig 3.3 alignment: TS hard-constraint screen,
in-GA repair, and elite extraction."""
import unittest

from backend_api.optimization_engine.constraint_repair import ConstraintRepair
from backend_api.optimization_engine.genetic_algorithm import GeneticAlgorithm
from backend_api.optimization_engine.tabu_search import TabuSearch
from backend_api.tests.test_institutional_readiness import fixture


class TabuScreenTests(unittest.TestCase):
    def setUp(self):
        self.pairs = [(1, 1), (2, 1)]
        self.fit = lambda a: 1.0 if a == [(2, 1)] else 0.0

    def test_without_screen_takes_improving_move(self):
        ts = TabuSearch(tabu_tenure=3, max_iterations=5)
        self.assertEqual(ts.refine([(1, 1)], self.fit, self.pairs), [(2, 1)])

    def test_screen_rejects_move_that_adds_violation(self):
        ts = TabuSearch(tabu_tenure=3, max_iterations=5)
        result = ts.refine(
            [(1, 1)], self.fit, self.pairs,
            violation_count_fn=lambda a: sum(1 for f, _ in a if f == 2),
        )
        self.assertEqual(result, [(1, 1)])

    def test_screen_with_real_constraint_engine(self):
        faculty, sections, policy = fixture()
        engine = ConstraintRepair(faculty, sections, policy)
        pairs = [(1, 101), (2, 101)]  # faculty 2 is Mathematics, section 101 needs CS
        fit = lambda a: 1.0 if a == [(2, 101)] else 0.0
        ts = TabuSearch(tabu_tenure=3, max_iterations=5)
        result = ts.refine(
            [(1, 101)], fit, pairs,
            violation_count_fn=lambda a: len(engine.detect_violations(a)),
        )
        self.assertEqual(result, [(1, 101)])


class GeneticRepairTests(unittest.TestCase):
    def setUp(self):
        self.pairs = [(1, 1), (2, 2), (3, 3)]
        self.calls = 0

        def repair(allocations):
            self.calls += 1
            return [p for p in allocations if p[0] != 2]

        self.repair = repair
        self.fit = lambda c: float(len(c.allocations))

    def test_repair_is_called_and_enforced(self):
        ga = GeneticAlgorithm(population_size=6, generations=3)
        best = ga.evolve(self.fit, self.pairs, repair_fn=self.repair)
        self.assertGreater(self.calls, 0)
        self.assertTrue(all(f != 2 for f, _ in best.allocations))

    def test_repair_is_optional(self):
        ga = GeneticAlgorithm(population_size=6, generations=3)
        best = ga.evolve(self.fit, self.pairs)
        self.assertIsNotNone(best)


class EliteTests(unittest.TestCase):
    def test_elites_are_distinct_sorted_and_capped(self):
        ga = GeneticAlgorithm(population_size=8, generations=3)
        ga.evolve(lambda c: float(len(c.allocations)), [(1, 1), (2, 2), (3, 3)],
                  repair_fn=lambda a: a)
        elites = ga.get_elites(3)
        self.assertLessEqual(len(elites), 3)
        self.assertGreaterEqual(len(elites), 1)
        keys = [tuple(sorted(e.allocations)) for e in elites]
        self.assertEqual(len(keys), len(set(keys)))
        fitnesses = [e.fitness for e in elites]
        self.assertEqual(fitnesses, sorted(fitnesses, reverse=True))


if __name__ == "__main__":
    unittest.main()
