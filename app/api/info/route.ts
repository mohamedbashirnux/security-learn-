import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Get IP address from headers
    const forwarded = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    const ip = forwarded?.split(',')[0] || realIp || 'Unknown';
    
    // Mask IP for privacy (show first 3 octets, mask last)
    const maskedIp = ip !== 'Unknown' ? 
      ip.split('.').slice(0, 3).join('.') + '.xxx' : 
      'Unable to detect';

    // For demo purposes, we'll use a simple geolocation
    // In production, you might use a service like ipapi.co or similar
    let locationData = {
      city: 'Unknown',
      country: 'Unknown',
      region: 'Unknown'
    };

    // Try to get location data (this is optional and might not work in all environments)
    try {
      if (ip !== 'Unknown' && !ip.includes('127.0.0.1') && !ip.includes('localhost')) {
        // For demo, we'll just return placeholder data
        // In production, you'd call a geolocation API here
        locationData = {
          city: 'Demo City',
          country: 'Demo Country', 
          region: 'Demo Region'
        };
      }
    } catch (error) {
      console.log('Geolocation lookup failed:', error);
    }

    return NextResponse.json({
      ip: maskedIp,
      ...locationData
    });

  } catch (error) {
    console.error('Error in info API:', error);
    return NextResponse.json({
      ip: 'Unable to detect',
      city: 'Unable to detect',
      country: 'Unable to detect',
      region: 'Unable to detect'
    });
  }
}