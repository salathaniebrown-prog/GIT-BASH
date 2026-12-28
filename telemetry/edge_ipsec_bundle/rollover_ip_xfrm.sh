#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x9f1e9986 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x12f38eba19f0d985b375114ae0f1d394860338b48d0e3352629f24b9a59c2eaef6f2078c 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xa05062c3 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x6fa7a4e56aa5b63fe4d6b32559537438087b84e1dee46d9d384f7c691590dc115a2cfda2 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x9f1e9986 2>/dev/null || true
