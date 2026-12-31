#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xca3cd589 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xfe5a187649a996256b64174a5312d916c0ff9b0c0672ebe5a62a01a88c2ff36dd0f3227a 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x0864b0ce reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xa4b936aff75f02358c01b31d4dd6982f935d6ac22d4fd927eced54fd2a1f955aa84ae79d 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xca3cd589 2>/dev/null || true
