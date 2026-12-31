#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x32bbb1c3 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x90198d2413322bf05bacf9e39f899520af3e3f2176f435af5d6585b0d9d5231acf1097ae 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xc197f75e reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x3ffafa363acdd5aa342f28692ca185c310c298b132d0ae8bb1dd1ad556de4e87ca3780fb 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x32bbb1c3 2>/dev/null || true
