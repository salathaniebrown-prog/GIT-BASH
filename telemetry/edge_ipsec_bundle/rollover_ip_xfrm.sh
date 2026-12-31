#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x3e867e04 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xd4f5e9d68823a2c9191f3de430cfa562aa2a65277131b636cf5941acd62ee58ea146d9ce 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xf6ae7aed reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x9373892f7f916cd85145f25bed92afde386646e92e4209476a36e3ce609956f7fd7d0cd9 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x3e867e04 2>/dev/null || true
