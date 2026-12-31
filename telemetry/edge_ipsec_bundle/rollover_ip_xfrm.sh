#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xca1fae42 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x5d1d91a702d29308f0c0d81e25b9806a3ab7f5f1f4226b92b8caacab51dd1f1e195351a2 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x37b5f67f reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x9137f96f53bfb415bd11c7d14f977bc91f8e23619eae69121d9916e894da3fa4843f8f6b 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xca1fae42 2>/dev/null || true
