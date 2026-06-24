import { useState } from 'react'
import ReceiptParser from './ReceiptParser'
function App() {
  const [count, setCount] = useState(0)

  return (
    <ReceiptParser />
  )
}

export default App
