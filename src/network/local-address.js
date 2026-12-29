// Optional manual fallback for LANs where the browser's mDNS names don't resolve.
export function isPrivateIPv4(value) {
  const parts = value.split(".");
  if (
    parts.length !== 4 ||
    !parts.every(
      (part) => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255,
    )
  )
    return false;
  const [first, second] = parts.map(Number);
  return (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
}

// Only edit the outgoing copy. Keep the browser's ICE credentials, ports,
// fingerprints and original local description intact.
export function localOffer(description, address) {
  if (description.type !== "offer" || !isPrivateIPv4(address)) {
    throw new Error("Expected a private IPv4 address for a local offer");
  }
  let found = false;
  const lines = description.sdp.split("\n").map((line) => {
    if (!line.startsWith("a=candidate:")) return line;
    const fields = line.split(" ");
    if (fields[6] !== "typ" || fields[7]?.trim() !== "host") return line;
    if (fields[4] === address) found = true;
    if (!fields[4]?.endsWith(".local")) return line;
    found = true;
    fields[4] = address;
    return fields.join(" ");
  });
  if (!found) throw new Error("No matching local candidate");
  return { type: "offer", sdp: lines.join("\n") };
}
