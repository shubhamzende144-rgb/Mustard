/**
 * Tour data configuration
 * Each room has: id, name, description, icon, panorama URL, thumbnail, and hotspots.
 * Hotspots link to other rooms and define their 3D position on the sphere.
 * 
 * Using high-quality CC0 equirectangular panoramas from Polyhaven for the demo.
 */

const TOUR_DATA = {
    hotelName: 'The Grand Mustard Hotel',
    hotelTagline: 'Luxury Redefined',
    rooms: [
        {
            id: 'lobby',
            name: 'Grand Lobby',
            description: 'Elegant entrance with marble floors',
            icon: '🏛️',
            panorama: 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/brown_photostudio_02_1k.hdr',
            // We'll use equirectangular JPGs instead - these are more compatible
            panoramaJpg: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=4096&h=2048&fit=crop',
            thumbnail: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=200&h=200&fit=crop',
            initialLookAt: { lon: 0, lat: 0 },
            hotspots: [
                {
                    id: 'to-lounge',
                    targetRoom: 'lounge',
                    label: 'Lounge Area',
                    position: { lon: 45, lat: -5 },
                    icon: '→'
                },
                {
                    id: 'to-restaurant',
                    targetRoom: 'restaurant',
                    label: 'Restaurant',
                    position: { lon: -60, lat: -5 },
                    icon: '→'
                }
            ]
        },
        {
            id: 'lounge',
            name: 'Executive Lounge',
            description: 'Relax in our premium lounge',
            icon: '🛋️',
            panoramaJpg: 'https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=4096&h=2048&fit=crop',
            thumbnail: 'https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=200&h=200&fit=crop',
            initialLookAt: { lon: 0, lat: 0 },
            hotspots: [
                {
                    id: 'to-lobby',
                    targetRoom: 'lobby',
                    label: 'Back to Lobby',
                    position: { lon: 180, lat: -5 },
                    icon: '→'
                },
                {
                    id: 'to-suite',
                    targetRoom: 'suite',
                    label: 'Presidential Suite',
                    position: { lon: -30, lat: -5 },
                    icon: '→'
                }
            ]
        },
        {
            id: 'restaurant',
            name: 'The Saffron Restaurant',
            description: 'Fine dining with panoramic views',
            icon: '🍽️',
            panoramaJpg: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=4096&h=2048&fit=crop',
            thumbnail: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=200&h=200&fit=crop',
            initialLookAt: { lon: 0, lat: 0 },
            hotspots: [
                {
                    id: 'to-lobby-from-rest',
                    targetRoom: 'lobby',
                    label: 'Back to Lobby',
                    position: { lon: 180, lat: -5 },
                    icon: '→'
                },
                {
                    id: 'to-pool',
                    targetRoom: 'pool',
                    label: 'Pool Area',
                    position: { lon: 90, lat: -5 },
                    icon: '→'
                }
            ]
        },
        {
            id: 'suite',
            name: 'Presidential Suite',
            description: 'Our most luxurious accommodation',
            icon: '👑',
            panoramaJpg: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=4096&h=2048&fit=crop',
            thumbnail: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=200&h=200&fit=crop',
            initialLookAt: { lon: 0, lat: 0 },
            hotspots: [
                {
                    id: 'to-lounge-from-suite',
                    targetRoom: 'lounge',
                    label: 'Back to Lounge',
                    position: { lon: 180, lat: -5 },
                    icon: '→'
                },
                {
                    id: 'to-bathroom',
                    targetRoom: 'bathroom',
                    label: 'En-suite Bathroom',
                    position: { lon: -90, lat: -5 },
                    icon: '→'
                }
            ]
        },
        {
            id: 'pool',
            name: 'Infinity Pool',
            description: 'Rooftop pool with city views',
            icon: '🏊',
            panoramaJpg: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=4096&h=2048&fit=crop',
            thumbnail: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=200&h=200&fit=crop',
            initialLookAt: { lon: 0, lat: 0 },
            hotspots: [
                {
                    id: 'to-restaurant-from-pool',
                    targetRoom: 'restaurant',
                    label: 'Back to Restaurant',
                    position: { lon: 180, lat: -5 },
                    icon: '→'
                },
                {
                    id: 'to-spa',
                    targetRoom: 'spa',
                    label: 'Spa & Wellness',
                    position: { lon: 60, lat: -5 },
                    icon: '→'
                }
            ]
        },
        {
            id: 'bathroom',
            name: 'Marble Bathroom',
            description: 'Luxurious marble-clad bathroom',
            icon: '🛁',
            panoramaJpg: 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=4096&h=2048&fit=crop',
            thumbnail: 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=200&h=200&fit=crop',
            initialLookAt: { lon: 0, lat: 0 },
            hotspots: [
                {
                    id: 'to-suite-from-bath',
                    targetRoom: 'suite',
                    label: 'Back to Suite',
                    position: { lon: 180, lat: -5 },
                    icon: '→'
                }
            ]
        },
        {
            id: 'spa',
            name: 'Spa & Wellness',
            description: 'Tranquil spa and wellness center',
            icon: '🧖',
            panoramaJpg: 'https://images.unsplash.com/photo-1540555700478-4be289fbec6d?w=4096&h=2048&fit=crop',
            thumbnail: 'https://images.unsplash.com/photo-1540555700478-4be289fbec6d?w=200&h=200&fit=crop',
            initialLookAt: { lon: 0, lat: 0 },
            hotspots: [
                {
                    id: 'to-pool-from-spa',
                    targetRoom: 'pool',
                    label: 'Back to Pool',
                    position: { lon: 180, lat: -5 },
                    icon: '→'
                },
                {
                    id: 'to-lobby-from-spa',
                    targetRoom: 'lobby',
                    label: 'Back to Lobby',
                    position: { lon: -90, lat: -5 },
                    icon: '→'
                }
            ]
        }
    ]
};

export default TOUR_DATA;
