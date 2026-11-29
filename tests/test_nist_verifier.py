import copy
import json
import unittest
from scripts.verify_nist import ROOT, validate_contract


class EvidenceContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.report = json.loads((ROOT / "docs/validation/benchmark.json").read_text())

    def changed(self):
        return copy.deepcopy(self.report)

    def test_complete_report_is_accepted(self):
        validate_contract(self.changed())

    def test_missing_hashes_are_rejected(self):
        report = self.changed()
        report["sourceHashes"] = {}
        with self.assertRaises(ValueError):
            validate_contract(report)

    def test_changed_source_hash_is_rejected(self):
        report = self.changed()
        report["sourceHashes"]["core.js"] = "0" * 64
        with self.assertRaises(ValueError):
            validate_contract(report)

    def test_lone_certified_final_point_is_not_a_complete_report(self):
        report = self.changed()
        case = report["cases"]["adsorption"]
        bfgs = next(r for r in case["runs"] if r["method"] == "bfgs")
        bfgs["trace"] = [bfgs["trace"][-1]]
        case["runs"] = [bfgs]
        with self.assertRaises(ValueError):
            validate_contract(report)

    def test_truncated_first_order_trace_is_rejected(self):
        report = self.changed()
        report["cases"]["adsorption"]["runs"][0]["trace"].pop()
        with self.assertRaises(ValueError):
            validate_contract(report)

    def test_missing_iteration_is_rejected(self):
        report = self.changed()
        report["cases"]["adsorption"]["runs"][0]["trace"][2]["iteration"] = 9
        with self.assertRaises(ValueError):
            validate_contract(report)

    def test_duplicated_method_is_rejected(self):
        report = self.changed()
        report["cases"]["adsorption"]["runs"][1]["method"] = "gradient"
        with self.assertRaises(ValueError):
            validate_contract(report)
