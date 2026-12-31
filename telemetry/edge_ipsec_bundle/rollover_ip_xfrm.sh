#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xbde546c1 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xe58975b8f349bd84dc220eb994829d0cdffc6128bd3e64efb03455547132f4419dbbee8c 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x7e7e7805 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xc2951e92d4f18d0b5a22356e53433ac33d8615325a3914460af162c816d0d90ccc6d359f 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xbde546c1 2>/dev/null || true
