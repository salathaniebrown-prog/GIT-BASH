#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x7f8c1b65 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xa15974909106bc9d468fbfc733a9ba31fcc2aab373276bdb02d1adc2fadc2569c648606e 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x3f769017 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xdaa359e42a39daa84f275602274cab3a9e3f87c89fa2b6706c43e9abce29dfc8826dcf8c 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x7f8c1b65 2>/dev/null || true
