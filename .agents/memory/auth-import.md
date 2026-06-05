---
name: Auth module import
description: How to correctly import User and LoginInput types for the auth context.
---

Import types from the workspace root export, not from sub-paths:

```ts
import type { User, LoginInput } from "@workspace/api-client-react";
```

Do NOT use: `import { User } from "@workspace/api-client-react/api.schemas"` — this path is not resolvable by TypeScript.

**Why:** The generated api.schemas.ts is not re-exported with a named sub-path in the package.json.
