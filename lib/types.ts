export type Profile={id:string;display_name:string|null;avatar_url:string|null;role:"member"|"admin"|"owner"|"developer";premium_status:"free"|"active"|"expired"};
export type Drama={id:string;title:string;synopsis:string|null;country:string;genre:string[];poster_url:string|null;banner_url:string|null;status:"draft"|"published"|"archived";is_premium:boolean};
export type Episode={id:string;drama_id:string;episode_number:number;title:string|null;video_hls_url:string|null;duration_seconds:number|null;is_premium:boolean;published_at:string|null};
