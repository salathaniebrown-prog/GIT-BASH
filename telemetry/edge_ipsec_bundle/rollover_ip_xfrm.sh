#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x71e55cbe reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xc2b8b04473c063ed9a106392ac539f602782973a100f636b37e0eb8f4e0e597c57f2adb6 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xf3bb20d0 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xb5145821f8ed4a9661e773dca97090eac19f4f2a8defba3d81939bfaf7b8dfca62af4e4d 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x71e55cbe 2>/dev/null || true
