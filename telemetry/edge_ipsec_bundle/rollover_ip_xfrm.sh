#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xaa2fac71 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xc5391008a97776cb67ea4fa3a2c6dd7e1d568704f5d58edd3ff39dff980c46798cfaea69 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xa1d02988 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xd2bf770b92e250311a9e4e951a2229e631545d5ec67e47da52f28cf5e2ac6b2083aa3188 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xaa2fac71 2>/dev/null || true
