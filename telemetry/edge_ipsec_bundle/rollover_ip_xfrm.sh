#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xff5aceb2 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x022bb88144e6b344f7848f3aa00d5b9e794b5851270cc89cc3d5a705fa8932cdd13f556a 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xd029317d reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xfd9feb79648baf0a55961d04c8d1a00e244a1fce732b5539250a45f69501da82a6b204d2 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xff5aceb2 2>/dev/null || true
