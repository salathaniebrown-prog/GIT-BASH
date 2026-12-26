#!/usr/bin/env bash
ip xfrm state flush && ip xfrm policy flush
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x4f4b845b reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xd776efaac1fedea6dc20bdee1b740c161801cc46445e266b51ed3207c6a4233d41f9ba37 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x82323b2b reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xc5885fe6862fd3ba2d04293923187091ccc044a481997259243241627bc63342aa4d6d81 128
ip xfrm policy add src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy add src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
