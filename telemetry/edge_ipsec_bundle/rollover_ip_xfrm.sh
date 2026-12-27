#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xabff89c6 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xc82310266742d314e838a8c66abde30f8e4398f71c6f996eab78bfcb9110426be391425d 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xe412f5d5 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xf501cb55bdf81fffe7940964b68fcadb7c76ccd599d8b4909ee549a257bb775b852558a0 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xabff89c6 2>/dev/null || true
