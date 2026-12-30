from napalm import get_network_driver

INVENTORY = [
    {'driver': 'nxos', 'host': '10.88.1.11', 'user': 'netops', 'cfg': 'nxos_leaf01.cfg'},
    {'driver': 'junos', 'host': '10.88.1.12', 'user': 'netops', 'cfg': 'junos_vc01.cfg'},
    {'driver': 'eos', 'host': '10.88.1.13', 'user': 'netops', 'cfg': 'eos_spine01.cfg'},
]

def deploy_with_diff_guard(node, password, dry_run=True):
    drv = get_network_driver(node['driver'])
    with drv(hostname=node['host'], username=node['user'], password=password) as dev:
        dev.load_merge_candidate(filename=node['cfg'])
        diff = dev.compare_config()
        if dry_run or not diff:
            dev.discard_config()
            return {'host': node['host'], 'status': 'DRY_RUN_DIFF_VERIFIED', 'diff': diff}
        dev.commit_config()
        return {'host': node['host'], 'status': 'COMMITTED', 'diff': diff}
