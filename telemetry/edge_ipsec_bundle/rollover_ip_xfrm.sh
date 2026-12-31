#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x4d3c8dfe reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x81c5c3dd7fbe7dacdbcb73e9b923baa76a751fc331d3b0590d1cf847e86300b060b568fe 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xc19cc271 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x9118f2c84c58c9b12baebc6a7f4e9ddba6c9defd5ba5737ecae03976e15f11121a9d7e78 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x4d3c8dfe 2>/dev/null || true
