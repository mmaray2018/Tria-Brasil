interface GeoRequest {
  headers?: Record<string, string | string[] | undefined>;
}

interface GeoResponse {
  status: (code: number) => GeoResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: Record<string, string | null>) => void;
}

function readHeader(req: GeoRequest, name: string): string | null {
  const raw = req.headers?.[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || typeof value !== 'string') return null;
  try {
    return decodeURIComponent(value).trim().slice(0, 80) || null;
  } catch {
    return value.trim().slice(0, 80) || null;
  }
}

export default function handler(req: GeoRequest, res: GeoResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const countryCode = readHeader(req, 'x-vercel-ip-country');
  const region = readHeader(req, 'x-vercel-ip-country-region');
  const city = readHeader(req, 'x-vercel-ip-city');

  res.status(200).json({
    countryCode,
    region,
    city,
  });
}
