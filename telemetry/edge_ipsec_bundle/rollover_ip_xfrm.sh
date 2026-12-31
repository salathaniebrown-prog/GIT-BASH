#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xe1b73ea6 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x41bbdbc850859e69b41da05f3223a68758b3313058939d3b9a319e253cc9fe22666076b9 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x0cd1941c reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x0a7c724902a1d5a954b1c0f435291a665c45ea2e9c2fddd1fb221aa1240331b1e4be8774 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xe1b73ea6 2>/dev/null || true
