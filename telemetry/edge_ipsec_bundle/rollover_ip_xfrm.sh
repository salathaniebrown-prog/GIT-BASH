#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x89554e68 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x44a57915ea8c1d08303ab381b313968f885e859b7fdb3e789c9022abd29f312e04a21d22 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x53132df3 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x2d269bc735d65b8df79c73774a6e4076502819637fde2067ce233ef295f77f471d0893bf 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x89554e68 2>/dev/null || true
