# @minda/domain

Pure business rules (feed-wedge forecast, paddock ranking, feed conversion, ...). No I/O, no clock reads, no randomness: inputs in, result out. The same code can run in the API, in a worker and, once offline lands, on the device.

- One folder per domain, exposed as a subpath export (`@minda/domain/system`).
- Every rule gets unit tests next to it. Legacy parity fixtures go here too.
- May import only `@minda/schemas`.
