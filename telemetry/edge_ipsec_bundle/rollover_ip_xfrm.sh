#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xc9929179 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xad1c7e2d9c245977776cb5f12c227b051fa4aa52da471e5859f52a3c428577b239b71f85 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x8aee5b40 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x9cd6e4ec8c69cbdc05880e4af8c76df2aa07b4b7fcac7f33a2b0426054527ec0964609c0 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xc9929179 2>/dev/null || true
