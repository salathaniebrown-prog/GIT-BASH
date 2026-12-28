#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x96577592 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x1f3c1b483d1dd11f56d4751b260fc85ec2cc8fe705e4595e8371d637df0a049cccb56f2d 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xa124db2d reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x7b829782a48bb1cd4036d1e223ffc6361e982bf5085c8a3c117f0955fa1c570a2318d5ae 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x96577592 2>/dev/null || true
