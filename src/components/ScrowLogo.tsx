interface ScrowLogoProps {
  size?: number
}

/** SCrow mark: a perched crow with a large S overlaid across it. */
export function ScrowLogo({ size = 56 }: ScrowLogoProps) {
  return (
    <img
      className="scrow-logo"
      src="/scrow-logo.png"
      width={size}
      height={size}
      alt="SCrow"
      title="SCrow"
    />
  )
}
