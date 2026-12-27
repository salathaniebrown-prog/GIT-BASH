#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xb0b67471 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x89995bde220fa0dd3d199f6805a14e62f5b9cafb4b351add1d24e112f0a39bee0b0ec7a1 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x2ce4c43b reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x922dc97b953c8d452690cbfdb7dc19cd1a8a88dbe40ff7ef671962a91f7036357408af39 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xb0b67471 2>/dev/null || true
