#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x0223384c reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x0d110ca233d97da31db3c7a9412230f4b4ee373e5eaa7ad1305ec6246e5e68e9fbad468d 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xf9b608b6 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x5464fa59e8d1bc206a7a7d374c3724110489dbf252600875175f80f65d7d0cc6517712ac 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x0223384c 2>/dev/null || true
