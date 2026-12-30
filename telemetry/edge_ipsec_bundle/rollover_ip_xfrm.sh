#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x43a3efab reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x2525141baee79a806fa71ae338f425d32912fd16225d27414e98b0f012f06188f578d3e8 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x0b5888a3 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xdf94d9b4e6a7ba652da5037c6e06ab6107112d4f36753f20a53113e0987b65620953febe 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x43a3efab 2>/dev/null || true
