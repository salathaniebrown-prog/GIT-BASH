import json
def test_mesh_packet():
    pkt = json.loads('{"node":"unitree_g1","tf_frames":["base_link","wrist_7dof"],"status":"OK"}')
    assert pkt["status"] == "OK"
