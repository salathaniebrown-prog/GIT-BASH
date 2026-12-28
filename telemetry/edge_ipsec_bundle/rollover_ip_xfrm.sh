#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xbf4c779f reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xf32282b3c60fd26d9bba5e669c510bc15e15bbdd58da7594751fc524dd46c485a3f45dfb 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xeed7dd71 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x3767591d9f3628a836a5f31363eb3ebb54ea9caf1eeaf93e66d1192a60a8e6f5a6a30b78 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xbf4c779f 2>/dev/null || true
