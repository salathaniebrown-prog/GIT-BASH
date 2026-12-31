#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xb21735e1 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x1bd7b5e785fa87a34088446985ea842a5cba25700a37b53cde8084d0c0bfd00ee54d79f6 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x6b8aab7f reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x5b15fe6b9043fe5431e07ebef14c49c3f24f397581a492e02017bf2ae1849f9664fde173 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xb21735e1 2>/dev/null || true
