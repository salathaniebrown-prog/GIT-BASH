#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x99f7c036 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x583df95275df0278b36e8584f8f9d9d274d86ce3a516cac2e8046147aa6ccd7c61d5b60e 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x592912e5 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xebb5010ce7da1d0dea52d869cc506623d23982e54a595713115ed072f42d479c6d0cbbf5 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x99f7c036 2>/dev/null || true
