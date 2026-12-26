resource "nsxt_policy_security_policy" "astra_zero_trust_dfw" {
  display_name = "ASTRA-ZERO-TRUST-MICROSEG"
  category     = "Application"
  stateful     = true
  rule {
    display_name = "DFW-1001-SGT-20-PROD-TO-SGT-10-CRYPTO-HSM"
    action       = "ALLOW"
    logged       = false
    notes        = "proto=TCP/8443-MTLS applied_to=SG-CRYPTO-VNICS"
  }
  rule {
    display_name = "DFW-1002-SGT-99-OOB-TO-SGT-ALL"
    action       = "ALLOW"
    logged       = false
    notes        = "proto=TCP/22-8335-TLS applied_to=SG-OOB-BASTION"
  }
  rule {
    display_name = "DFW-9999-ANY-TO-ANY"
    action       = "DROP"
    logged       = false
    notes        = "proto=ANY applied_to=DISTRIBUTED_ALL"
  }
}
