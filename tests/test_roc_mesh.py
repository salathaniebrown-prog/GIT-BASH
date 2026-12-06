import json, sys, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "mcp-servers"))

import coding_core
import ed25519_signer
import ground_station_pass
import drone_flock_swarm
import mesh_quorum
import acoustic_modem
import acoustic_demod
import alstra_astra_roc
import oscal_exporter
import kev_inspector
import sbom_generator
import incident_playbook
import omni_artifact_forge

class TestRocMeshSuite(unittest.TestCase):
    def test_01_ast_and_audit(self):
        audit = coding_core.audit_codebase()
        ok, tot = audit["healthy_modules"].split("/")
        self.assertEqual(ok, tot)

    def test_02_ed25519_sign_verify(self):
        payload = {"unit": "GIT-BASH", "check": 42}
        signed = ed25519_signer.sign_payload(payload)
        ver = ed25519_signer.verify_payload({**payload, **signed})
        self.assertTrue(ver["verified"])

    def test_03_bft_quorum_and_acoustic_modem(self):
        q = mesh_quorum.compute_byzantine_quorum("CI_TEST")
        self.assertTrue(q["quorum_reached"])
        tx = acoustic_modem.encode_proof_to_fsk_wav(play_audio=False)
        self.assertGreater(tx["wav_bytes"], 1000)
        rx = acoustic_demod.demodulate_fsk_wav()
        self.assertTrue(rx["bit_exact_match"])

    def test_04_oscal_and_sbom(self):
        oscal = oscal_exporter.generate_oscal_package()
        self.assertEqual(oscal["plan-of-action-and-milestones"]["summary"]["total_controls_exported"], 546)
        sbom = sbom_generator.generate_cyclonedx_sbom()
        self.assertEqual(sbom["bomFormat"], "CycloneDX")

    def test_05_omni_artifact(self):
        art = omni_artifact_forge.forge_omni_artifact()
        self.assertEqual(art["cross_synthesis"]["unified_skill_count"], 7)

if __name__ == "__main__":
    unittest.main(verbosity=2)
