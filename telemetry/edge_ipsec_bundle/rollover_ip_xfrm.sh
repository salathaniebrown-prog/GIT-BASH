#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xbc285ada reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x25c7a100cfbc719fbc1d6d1fb5d8fc6dd3d3a447a52f1fadc27e74d25572b685906da67d 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x30887365 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x86447e12c7fbf62e6b6b761e6255bd8e81f79f0b3cda341463074933ed5223ff360eb71f 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xbc285ada 2>/dev/null || true
