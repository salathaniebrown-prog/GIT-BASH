#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x1d59088c reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x14cb4045a2f372198b49cb865a9feef204787cbcfe35564d5fadd63a2b25ca6ab53e1ff4 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xd4dd2b44 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x754d11350a3be1355bf4e113d9e4d4df20351a4888fbd6b676478e4eb6b8ed234263249f 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x1d59088c 2>/dev/null || true
