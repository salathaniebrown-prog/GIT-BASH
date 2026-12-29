#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xa70255d4 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xa880228ca7263811593d42a5dcb2e3b9fc028742ab144ca406c8d84ae93d1c1a13f9d451 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x6f33b662 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xe0be6ad838d06409f65a20d7c6bffab74fbe7c23f8902a2c3b962e2da3ed825ff3aa6c68 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xa70255d4 2>/dev/null || true
