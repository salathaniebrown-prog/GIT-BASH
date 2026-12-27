#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xd1f143b1 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x63c638eff47e9103ebfa808f241f95cc96cbab2bcc06c4f3a32e8ed39642386aee2ef61b 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x5013115c reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xc9613aabd5b6f92723c25fa2b81aa70bd17f68892e23499be186b9ccf2d94058917eeb14 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xd1f143b1 2>/dev/null || true
