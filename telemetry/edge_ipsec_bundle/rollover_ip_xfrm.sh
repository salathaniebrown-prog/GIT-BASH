#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x0387cd5b reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x09e39714f8c74230681f2f988fac99eb00db71dd28b1ce2af9666152539f873dc4966275 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x51ae014c reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xa6ff34c33ff2f6c17eb163109cc7c6a25bfd465ac0983699958f9ef4a272dbe22fd03ae7 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x0387cd5b 2>/dev/null || true
