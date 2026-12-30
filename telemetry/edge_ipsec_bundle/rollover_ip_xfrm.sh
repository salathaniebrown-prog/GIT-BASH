#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xe4c65f36 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x7e16f2bdca3bc936f4e8c66e368883d0e2f7c187f844ac004aaefbb8e77fcff95077ea22 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x4efbb0d8 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x34ee3414ba7f274210a4c62fbd3c9decb303eb5a3aae20621a6a38c077183fdf46865d54 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xe4c65f36 2>/dev/null || true
