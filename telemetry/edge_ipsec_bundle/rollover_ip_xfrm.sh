#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x973c0d34 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xf8e6c8e5e43c9853d190552923833089d6435246c426adcfa9de0851f3cbfede77875b93 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xef113dea reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x75ad08611ce893ba5f6da88fd5917fe06b05cb6354bb5fa00e1c4b050fc57a17338535d7 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x973c0d34 2>/dev/null || true
