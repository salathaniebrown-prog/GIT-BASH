#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x546a326d reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xdbcbfd246dc646bf5e30afb22fcf8c5607c26c1495bf2923ae8473995baaf99e83726066 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x56638f8d reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x860c0ba5879dc57e7c7158349e97f57a86021884355b0df7a46ae2e21e2f76e0953cd42f 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x546a326d 2>/dev/null || true
