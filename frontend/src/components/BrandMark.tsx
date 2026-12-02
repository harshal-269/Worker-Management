import logo from "../assets/localworker-logo.svg";

export default function BrandMark({ size = 40 }: { size?: number }) {
  return <img src={logo} alt="" aria-hidden="true" width={size} height={size} style={{ width: size, height: size, flexShrink: 0 }} />;
}
