-- AI-Powered Smart Agriculture Assistant
-- Seed Data for Knowledge Base (crops, diseases, care_tips)
-- Matches the Week 04 Updated ER Diagram and FR-16 (no chemical dosages).
-- Safe to run multiple times (idempotent).

-- ---------------------------------------------------------------------------
-- Crops
-- ---------------------------------------------------------------------------
insert into public.crops (name_en, name_bn, is_active) values
  ('Rice', 'ধান', true),
  ('Potato', 'আলু', true),
  ('Tomato', 'টমেটো', true),
  ('Brinjal', 'বেগুন', true),
  ('Maize', 'ভুট্টা', true),
  ('Jute', 'পাট', true)
on conflict (name_en) do update
  set name_bn = excluded.name_bn,
      is_active = true;

-- ---------------------------------------------------------------------------
-- Diseases
-- ---------------------------------------------------------------------------
insert into public.diseases (crop_id, name_en, name_bn, symptoms_en, symptoms_bn, is_active)
select c.crop_id, d.name_en, d.name_bn, d.symptoms_en, d.symptoms_bn, true
from (
  values
    ('Rice', 'Rice Blast', 'ধানের ব্লাস্ট রোগ', 'Spindle-shaped spots with grey or whitish centres and dark brown borders on leaves.', 'পাতায় মাকু আকৃতির দাগ দেখা যায় যার মাঝখান ধূসর বা সাদাটে এবং কিনারা গাঢ় বাদামী।'),
    ('Rice', 'Brown Spot', 'বাদামী দাগ রোগ', 'Oval or circular brown spots with yellow halos scattered across leaf blades.', 'পাতায় ডিম্বাকৃতির বা গোলাকার বাদামী দাগ দেখা যায় এবং চারপাশে হলুদ আভা থাকে।'),
    ('Rice', 'Bacterial Leaf Blight', 'পাতাপোড়া রোগ', 'Water-soaked stripes along leaf margins that turn yellow and dry out.', 'পাতার কিনারা বরাবর জলছোপ ধরা দাগ দেখা যায় যা পরে হলুদ হয়ে শুকিয়ে যায়।'),

    ('Potato', 'Late Blight', 'নাবী ধ্বসা রোগ', 'Dark water-soaked lesions on leaves and stems with white mouldy growth underneath in damp weather.', 'পাতা ও কাণ্ডে কালচে জলছোপ দাগ পড়ে এবং আর্দ্র আবহাওয়ায় নিচে সাদা ছত্রাক দেখা যায়।'),
    ('Potato', 'Early Blight', 'আগাম ধ্বসা রোগ', 'Dark brown spots with concentric rings (target pattern) starting on older lower leaves.', 'নিচের বয়স্ক পাতায় গাঢ় বাদামী দাগ পড়ে যাতে গোল বলয়ের মতো স্তর দেখা যায়।'),
    ('Potato', 'Black Scurf', 'কালো দাগ রোগ', 'Stunted shoots and dark sclerotia crusts on tubers and lower stems.', 'চারা দুর্বল হয় এবং কন্দ ও গোড়ায় কালো আস্তরণ দেখা যায়।'),

    ('Tomato', 'Early Blight', 'আগাম ধ্বসা রোগ', 'Dark concentric-ring spots on older leaves surrounded by yellowing tissue.', 'বয়স্ক পাতায় বলয়যুক্ত গাঢ় বাদামী দাগ এবং চারপাশে হলুদ ভাব দেখা যায়।'),
    ('Tomato', 'Late Blight', 'নাবী ধ্বসা রোগ', 'Irregular pale-green to dark-brown blotches spreading rapidly on leaves in cool wet weather.', 'ঠান্ডা ও ভেজা আবহাওয়ায় পাতায় দ্রুত ছড়িয়ে পড়া গাঢ় বাদামী দাগ দেখা যায়।'),
    ('Tomato', 'Leaf Curl', 'পাতা কোঁকড়ানো রোগ', 'Upward curling, puckering, and yellowing of young leaves with stunted plant growth.', 'কচি পাতা উপরের দিকে কুঁকড়ে যায়, হলুদ হয় এবং গাছের বৃদ্ধি কমে যায়।'),

    ('Brinjal', 'Bacterial Wilt', 'ব্যাকটেরিয়াল ঢলে পড়া রোগ', 'Sudden wilting of green leaves while stems remain upright without yellowing first.', 'গাছের পাতা সবুজ থাকা অবস্থাতেই হঠাৎ ঢলে পড়ে।'),
    ('Brinjal', 'Leaf Curl', 'পাতা কোঁকড়ানো রোগ', 'Curled, thickened small leaves and reduced flowering caused by viral spread via whiteflies.', 'পাতা ছোট হয়ে কুঁকড়ে ও পুরু হয়ে যায় এবং ফুল কম আসে।'),
    ('Brinjal', 'Phomopsis Blight', 'ফোমোপসিস ধ্বসা রোগ', 'Circular grey-brown spots on leaves and sunken dark lesions on fruits.', 'পাতায় গোলাকার ধূসর-বাদামী দাগ এবং ফলে ডুবে যাওয়া কালচে দাগ দেখা যায়।'),

    ('Maize', 'Fall Armyworm Damage', 'ফল আর্মিওয়ার্মের ক্ষতি', 'Ragged window-pane holes in whorl leaves with sawdust-like frass near the central shoot.', 'কেন্দ্রীয় পাতায় অনিয়মিত ছিদ্র এবং কাঠের গুঁড়ার মতো মল দেখা যায়।'),
    ('Maize', 'Leaf Blight', 'পাতা পোড়া রোগ', 'Long, boat-shaped greyish-green to tan lesions along leaf blades.', 'পাতায় লম্বা নৌকা আকৃতির ধূসর-সবুজ থেকে হালকা বাদামী দাগ দেখা যায়।'),
    ('Maize', 'Common Rust', 'সাধারণ মরিচা রোগ', 'Small cinnamon-brown powdery pustules scattered on both sides of leaves.', 'পাতার উভয় পাশে ছোট দারুচিনি-বাদামী গুঁড়োযুক্ত ফোসকা দেখা যায়।'),

    ('Jute', 'Stem Rot', 'কাণ্ড পচা রোগ', 'Dark brown lesions near the stem base causing lodging and rotting of bark fibres.', 'কাণ্ডের গোড়ার কাছে গাঢ় বাদামী দাগ পড়ে এবং আঁশ পচে যায়।'),
    ('Jute', 'Anthracnose', 'অ্যানথ্রাকনোজ রোগ', 'Sunken dark spots on stems and leaves that crack as plants grow.', 'কাণ্ড ও পাতায় ডুবে যাওয়া কালচে দাগ পড়ে যা বড় হলে ফেটে যায়।'),
    ('Jute', 'Root Rot', 'শিকড় পচা রোগ', 'Yellowing and wilting of plants with blackened, decaying roots.', 'গাছ হলুদ হয়ে ঢলে পড়ে এবং শিকড় কালো হয়ে পচে যায়।')
) as d(crop_name, name_en, name_bn, symptoms_en, symptoms_bn)
join public.crops c on c.name_en = d.crop_name
on conflict (crop_id, name_en) do update
  set name_bn = excluded.name_bn,
      symptoms_en = excluded.symptoms_en,
      symptoms_bn = excluded.symptoms_bn,
      is_active = true;

-- ---------------------------------------------------------------------------
-- General Crop Care Tips (disease_id IS NULL: fertilizer, watering, cultivation)
-- ---------------------------------------------------------------------------
insert into public.care_tips (crop_id, disease_id, tip_type, content_en, content_bn)
select c.crop_id, null, t.tip_type, t.content_en, t.content_bn
from (
  values
    ('Rice', 'fertilizer', 'Mix well-rotted compost into the soil before planting.', 'রোপণের আগে মাটিতে ভালোভাবে পচা জৈব সার মিশিয়ে দিন।'),
    ('Rice', 'fertilizer', 'Add fertilizer in small amounts at several growth stages and avoid excess nitrogen.', 'বৃদ্ধির বিভিন্ন ধাপে অল্প করে সার দিন এবং অতিরিক্ত নাইট্রোজেন এড়িয়ে চলুন।'),
    ('Rice', 'watering', 'Keep the field moist in the early growth stage and drain extra water after heavy rain.', 'প্রাথমিক বৃদ্ধির সময় জমি আর্দ্র রাখুন এবং ভারী বৃষ্টির পর অতিরিক্ত পানি নিষ্কাশন করুন।'),
    ('Rice', 'cultivation', 'Choose healthy seedlings, keep proper spacing, and inspect leaves every few days.', 'সুস্থ চারা নির্বাচন করুন, সঠিক দূরত্ব বজায় রাখুন এবং কয়েক দিন পরপর পাতা পরীক্ষা করুন।'),

    ('Potato', 'fertilizer', 'Use well-rotted compost before planting and apply potash in split stages at earthing up.', 'রোপণের আগে জৈব সার ব্যবহার করুন এবং মাটি তোলার সময় ধাপে ধাপে পটাশ প্রয়োগ করুন।'),
    ('Potato', 'watering', 'Keep soil evenly moist without waterlogging, and water early in the day.', 'জলাবদ্ধতা ছাড়া মাটি সমানভাবে আর্দ্র রাখুন এবং সকালের দিকে সেচ দিন।'),
    ('Potato', 'cultivation', 'Earth up rows so tubers stay covered and rotate with non-potato crops each season.', 'আলু ঢেকে রাখতে সারিতে মাটি তুলে দিন এবং প্রতি মৌসুমে শস্য পর্যায় অনুসরণ করুন।'),

    ('Tomato', 'fertilizer', 'Prepare beds with compost before transplanting and feed lightly after flowering begins.', 'চারা রোপণের আগে বেডে কম্পোস্ট মেশান এবং ফুল আসার পর হালকা সার দিন।'),
    ('Tomato', 'watering', 'Water at the plant base in the morning, keeping moisture steady to reduce fruit cracking.', 'সকালে গাছের গোড়ায় পানি দিন এবং ফল ফাটা কমাতে আর্দ্রতা স্থির রাখুন।'),
    ('Tomato', 'cultivation', 'Stake plants, prune lower leaves for airflow, and check leaf undersides weekly.', 'গাছে খুঁটি দিন, বাতাস চলাচলের জন্য নিচের পাতা ছাঁটাই করুন এবং প্রতি সপ্তাহে পাতার নিচে দেখুন।'),

    ('Brinjal', 'fertilizer', 'Mix compost into the planting pit and top-dress lightly after the first harvest.', 'গর্তে কম্পোস্ট মিশিয়ে চারা লাগান এবং প্রথম ফল সংগ্রহের পর হালকা উপরি সার দিন।'),
    ('Brinjal', 'watering', 'Water deeply twice a week and mulch to keep soil moisture steady without standing water.', 'সপ্তাহে দুবার গভীরভাবে সেচ দিন এবং জমে থাকা পানি এড়িয়ে মালচ ব্যবহার করুন।'),
    ('Brinjal', 'cultivation', 'Prune damaged shoots, inspect for whiteflies, and rotate away from solanaceous crops.', 'ক্ষতিগ্রস্ত ডাল ছাঁটাই করুন, সাদা মাছি পরীক্ষা করুন এবং শস্য পর্যায় মানুন।'),

    ('Maize', 'fertilizer', 'Add compost before sowing and split nitrogen applications at knee-high and tasselling stages.', 'বপনের আগে কম্পোস্ট দিন এবং হাঁটু-সমান ও মোচা বের হওয়ার সময় ধাপে সার দিন।'),
    ('Maize', 'watering', 'Prioritize irrigation at tasselling and grain filling while avoiding seedling waterlogging.', 'মোচা ও দানা গঠনের সময় সেচ নিশ্চিত করুন এবং চারা অবস্থায় জলাবদ্ধতা এড়িয়ে চলুন।'),
    ('Maize', 'cultivation', 'Thin plants properly, keep the field weed-free early, and inspect the whorl each morning.', 'সঠিক দূরত্বে চারা পাতলা করুন, আগাছা পরিষ্কার রাখুন এবং সকালে পাতার কুঁড়ি দেখুন।'),

    ('Jute', 'fertilizer', 'Mix organic compost before sowing and avoid heavy fertilizer on overly dry soil.', 'বপনের আগে জৈব সার দিন এবং খুব শুষ্ক মাটিতে ভারী সার প্রয়োগ এড়িয়ে চলুন।'),
    ('Jute', 'watering', 'Keep soil moist during the first month and drain standing water promptly after rain.', 'প্রথম মাসে মাটি আর্দ্র রাখুন এবং বৃষ্টির পর জমে থাকা পানি দ্রুত সরিয়ে দিন।'),
    ('Jute', 'cultivation', 'Thin seedlings 15 to 20 days after sowing and harvest at the early pod stage for quality fibre.', 'বপনের ১৫-২০ দিন পর চারা পাতলা করুন এবং ভালো আঁশের জন্য আগাম ফল পর্যায়ে কাটুন।')
) as t(crop_name, tip_type, content_en, content_bn)
join public.crops c on c.name_en = t.crop_name
where not exists (
  select 1 from public.care_tips ct
  where ct.crop_id = c.crop_id
    and ct.disease_id is null
    and ct.tip_type = t.tip_type
    and ct.content_en = t.content_en
);

-- ---------------------------------------------------------------------------
-- Disease-specific Prevention & Care Tips (FR-14, FR-16 safe)
-- ---------------------------------------------------------------------------
insert into public.care_tips (crop_id, disease_id, tip_type, content_en, content_bn)
select d.crop_id, d.disease_id, t.tip_type, t.content_en, t.content_bn
from (
  values
    ('Rice', 'Rice Blast', 'prevention', 'Avoid excessive nitrogen fertilizer and maintain clean field bunds.', 'অতিরিক্ত নাইট্রোজেন সার এড়িয়ে চলুন এবং জমির আইল পরিষ্কার রাখুন।'),
    ('Rice', 'Rice Blast', 'care', 'Keep shallow standing water steady and consult a local agriculture extension officer if lesions spread rapidly.', 'হালকা পানি ধরে রাখুন এবং দাগ দ্রুত ছড়ালে স্থানীয় কৃষি কর্মকর্তার পরামর্শ নিন।'),
    ('Rice', 'Brown Spot', 'prevention', 'Use healthy certified seeds and balance soil organic matter and potash.', 'সুস্থ ও প্রত্যয়িত বীজ ব্যবহার করুন এবং মাটিতে জৈব সার ও পটাশের ভারসাম্য রাখুন।'),
    ('Rice', 'Brown Spot', 'care', 'Improve field drainage and seek advice from your local extension office before any treatment.', 'জমির পানি নিষ্কাশন ভালো করুন এবং যেকোনো ব্যবস্থার আগে কৃষি কর্মকর্তার পরামর্শ নিন।'),
    ('Rice', 'Bacterial Leaf Blight', 'prevention', 'Avoid moving water directly from infected plots to healthy plots.', 'আক্রান্ত জমি থেকে সরাসরি সুস্থ জমিতে পানি প্রবাহ এড়িয়ে চলুন।'),
    ('Rice', 'Bacterial Leaf Blight', 'care', 'Drain excess water briefly and avoid top-dressing nitrogen while symptoms are active.', 'অতিরিক্ত পানি সাময়িকভাবে সরিয়ে দিন এবং লক্ষণ থাকা অবস্থায় ইউরিয়া সার দেওয়া বন্ধ রাখুন।'),

    ('Potato', 'Late Blight', 'prevention', 'Plant disease-free seed tubers and ensure good row spacing for airflow.', 'রোগমুক্ত বীজ আলু রোপণ করুন এবং বাতাস চলাচলের জন্য সারির দূরত্ব ঠিক রাখুন।'),
    ('Potato', 'Late Blight', 'care', 'Remove heavily blighted leaves carefully, avoid evening overhead watering, and contact your local extension officer promptly.', 'আক্রান্ত পাতা সাবধানে সরান, সন্ধ্যায় সেচ এড়িয়ে চলুন এবং দ্রুত কৃষি কর্মকর্তার সাথে যোগাযোগ করুন।'),
    ('Potato', 'Early Blight', 'prevention', 'Rotate potatoes with non-host crops and clear old crop debris after harvest.', 'অন্য ফসলের সাথে শস্য পর্যায় করুন এবং ফসল তোলার পর অবশিষ্টাংশ পরিষ্কার করুন।'),
    ('Potato', 'Early Blight', 'care', 'Water at the base rather than wetting foliage and keep plant nutrition balanced.', 'পাতায় না ভিজিয়ে গোড়ায় পানি দিন এবং সুষম পুষ্টি বজায় রাখুন।'),
    ('Potato', 'Black Scurf', 'prevention', 'Inspect seed tubers before planting and avoid planting in cold waterlogged soil.', 'রোপণের আগে বীজ আলু পরীক্ষা করুন এবং ঠান্ডা জলাবদ্ধ মাটিতে রোপণ এড়িয়ে চলুন।'),
    ('Potato', 'Black Scurf', 'care', 'Harvest promptly once skins set and rotate away from potato next season.', 'আলু পরিপক্ব হলে দ্রুত তুলুন এবং পরের মৌসুমে অন্য ফসল চাষ করুন।'),

    ('Tomato', 'Early Blight', 'prevention', 'Mulch soil around plants to stop soil splash onto lower leaves.', 'নিচের পাতায় মাটি ছিটানো রোধ করতে গাছের গোড়ায় মালচ দিন।'),
    ('Tomato', 'Early Blight', 'care', 'Prune affected lower leaves and water only at the soil surface.', 'আক্রান্ত নিচের পাতা ছাঁটাই করুন এবং শুধু মাটির গোড়ায় পানি দিন।'),
    ('Tomato', 'Late Blight', 'prevention', 'Stake tomato plants to improve airflow and dry leaves quickly after dew.', 'বাতাস চলাচল বাড়াতে খুঁটি দিন যাতে শিশির দ্রুত শুকিয়ে যায়।'),
    ('Tomato', 'Late Blight', 'care', 'Isolate or remove severely affected plants and consult an agricultural extension officer.', 'মারাত্মক আক্রান্ত গাছ আলাদা বা অপসারণ করুন এবং কৃষি কর্মকর্তার পরামর্শ নিন।'),
    ('Tomato', 'Leaf Curl', 'prevention', 'Protect young seedlings with fine insect mesh and control weeds around beds.', 'চারা অবস্থায় পাতলা জাল দিয়ে ঢেকে রাখুন এবং বেডের চারপাশের আগাছা পরিষ্কার রাখুন।'),
    ('Tomato', 'Leaf Curl', 'care', 'Remove severely curled plants early so whiteflies do not spread the virus.', 'সাদা মাছি দ্বারা ভাইরাস ছড়ানো রোধে মারাত্মক আক্রান্ত গাছ শুরুতেই তুলে ফেলুন।'),

    ('Brinjal', 'Bacterial Wilt', 'prevention', 'Use well-drained raised beds and rotate brinjal with non-solanaceous crops.', 'পানি নিষ্কাশনযুক্ত উঁচু বেডে চাষ করুন এবং শস্য পর্যায় মানুন।'),
    ('Brinjal', 'Bacterial Wilt', 'care', 'Uproot wilted plants with roots and avoid reusing contaminated soil water.', 'ঢলে পড়া গাছ শিকড়সহ তুলে ফেলুন এবং আক্রান্ত জমির পানি অন্যত্র নেবেন না।'),
    ('Brinjal', 'Leaf Curl', 'prevention', 'Monitor leaf undersides for whiteflies and keep border weeds cleared.', 'পাতার নিচে সাদা মাছি পর্যবেক্ষণ করুন এবং সীমানার আগাছা পরিষ্কার রাখুন।'),
    ('Brinjal', 'Leaf Curl', 'care', 'Remove heavily infected shoots and consult your local extension officer.', 'বেশি আক্রান্ত ডাল সরিয়ে ফেলুন এবং স্থানীয় কৃষি কর্মকর্তার পরামর্শ নিন।'),
    ('Brinjal', 'Phomopsis Blight', 'prevention', 'Use clean seed and avoid overhead irrigation that splashes spores.', 'পরিষ্কার বীজ ব্যবহার করুন এবং উপর থেকে পানি ছিটানো এড়িয়ে চলুন।'),
    ('Brinjal', 'Phomopsis Blight', 'care', 'Collect and safely discard spotted fruits and damaged leaves.', 'দাগযুক্ত ফল ও ক্ষতিগ্রস্ত পাতা সংগ্রহ করে নিরাপদে সরিয়ে ফেলুন।'),

    ('Maize', 'Fall Armyworm Damage', 'prevention', 'Plant early in the season and inspect young whorls twice a week.', 'মৌসুমের শুরুতে বপন করুন এবং সপ্তাহে দুবার কচি পাতার কুঁড়ি পরীক্ষা করুন।'),
    ('Maize', 'Fall Armyworm Damage', 'care', 'Hand-pick visible egg masses or larvae on small plots and contact an extension officer if infestation spreads.', 'ছোট জমিতে ডিম বা কীড়া হাতে তুলে নষ্ট করুন এবং আক্রমণ বাড়লে কৃষি কর্মকর্তার সাহায্য নিন।'),
    ('Maize', 'Leaf Blight', 'prevention', 'Choose tolerant varieties and plough down infected crop residue after harvest.', 'সহনশীল জাত নির্বাচন করুন এবং ফসল কাটার পর আক্রান্ত অবশিষ্টাংশ মাটিতে মিশিয়ে দিন।'),
    ('Maize', 'Leaf Blight', 'care', 'Avoid excess plant density so air circulates well between rows.', 'সারির মধ্যে বাতাস চলাচলের জন্য অতিরিক্ত ঘন রোপণ এড়িয়ে চলুন।'),
    ('Maize', 'Common Rust', 'prevention', 'Plant recommended seasonal hybrids at proper spacing.', 'সঠিক দূরত্বে মৌসুমি অনুমোদিত জাত বপন করুন।'),
    ('Maize', 'Common Rust', 'care', 'Monitor upper leaves and seek extension advice if pustules cover young plants.', 'উপরের পাতা পর্যবেক্ষণ করুন এবং কচি গাছে বেশি ছড়ালে কৃষি কর্মকর্তার পরামর্শ নিন।'),

    ('Jute', 'Stem Rot', 'prevention', 'Drain standing water promptly and avoid overly dense plant stands.', 'জমে থাকা পানি দ্রুত সরান এবং অতিরিক্ত ঘন গাছ রাখা এড়িয়ে চলুন।'),
    ('Jute', 'Stem Rot', 'care', 'Remove rotted stems before retting and rotate with rice or pulses next season.', 'জাগ দেওয়ার আগে পচা গাছ সরিয়ে ফেলুন এবং পরের মৌসুমে ধান বা ডাল চাষ করুন।'),
    ('Jute', 'Anthracnose', 'prevention', 'Use clean healthy seed from disease-free fields.', 'রোগমুক্ত জমি থেকে সংগৃহীত সুস্থ বীজ ব্যবহার করুন।'),
    ('Jute', 'Anthracnose', 'care', 'Thin overcrowded seedlings early to keep stems dry and healthy.', 'কাণ্ড শুষ্ক ও সুস্থ রাখতে অতিরিক্ত ঘন চারা শুরুতেই পাতলা করুন।'),
    ('Jute', 'Root Rot', 'prevention', 'Improve field drainage and avoid planting in waterlogged low pockets.', 'জমির পানি নিষ্কাশন ব্যবস্থা উন্নত করুন এবং জলাবদ্ধ নিচু স্থানে বপন এড়িয়ে চলুন।'),
    ('Jute', 'Root Rot', 'care', 'Uproot decaying plants early and consult a local agriculture extension officer.', 'পচে যাওয়া গাছ শুরুতেই তুলে ফেলুন এবং স্থানীয় কৃষি কর্মকর্তার পরামর্শ নিন।')
) as t(crop_name, disease_name, tip_type, content_en, content_bn)
join public.crops c on c.name_en = t.crop_name
join public.diseases d on d.crop_id = c.crop_id and d.name_en = t.disease_name
where not exists (
  select 1 from public.care_tips ct
  where ct.crop_id = d.crop_id
    and ct.disease_id = d.disease_id
    and ct.tip_type = t.tip_type
    and ct.content_en = t.content_en
);
