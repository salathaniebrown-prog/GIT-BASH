#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x5bdb0477 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x96058f1e55965b2124e6b5623a51e213547e16579856f93c96c5347d54263fa8b574c484 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x65d712f4 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x40f7b18ff1a9aa59e685db646729bbe475b90d9f4bb74dcbd79bbf62521b1f58f041be1a 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x5bdb0477 2>/dev/null || true
