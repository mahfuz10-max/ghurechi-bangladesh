import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon'
import { distance } from '@turf/distance'
import boundaries from './districts.json' with { type: 'json' }

export { bn } from './year.js'
export const districts = `বাগেরহাট|89.79|22.65
বান্দরবান|92.218|22.195
বরগুনা|90.116|22.16
বরিশাল|90.371|22.702|barishal
ভোলা|90.645|22.688
বগুড়া|89.37|24.85|bogura
ব্রাহ্মণবাড়িয়া|91.11|23.96|brahmanbaria
চাঁদপুর|90.665|23.233
চট্টগ্রাম|91.813|22.356|chattogram ctg
চুয়াডাঙ্গা|88.854|23.641
কুমিল্লা|91.183|23.46|cumilla
কক্সবাজার|91.976|21.427|cox bazar coxsbazar
ঢাকা|90.412|23.81|dacca
দিনাজপুর|88.635|25.625
ফরিদপুর|89.853|23.607
ফেনী|91.397|23.015
গাইবান্ধা|89.54|25.329
গাজীপুর|90.42|24.00
গোপালগঞ্জ|89.828|23.005
হবিগঞ্জ|91.417|24.375
জামালপুর|89.94|24.932
যশোর|89.214|23.166|jashore
ঝালকাঠি|90.2|22.64|jhalokathi
ঝিনাইদহ|89.15|23.545
জয়পুরহাট|89.025|25.101
খাগড়াছড়ি|91.984|23.119|khagrachari
খুলনা|89.54|22.845
কিশোরগঞ্জ|90.777|24.444
কুড়িগ্রাম|89.645|25.805
কুষ্টিয়া|89.123|23.902
লক্ষ্মীপুর|90.829|22.944
লালমনিরহাট|89.448|25.914
মাদারীপুর|90.2|23.165
মাগুরা|89.42|23.487
মানিকগঞ্জ|90.0|23.86
মৌলভীবাজার|91.777|24.483|moulvibazar
মেহেরপুর|88.633|23.778
মুন্সিগঞ্জ|90.531|23.545
ময়মনসিংহ|90.406|24.748
নওগাঁ|88.93|24.794
নড়াইল|89.5|23.173
নারায়ণগঞ্জ|90.503|23.623
নরসিংদী|90.718|23.923
নাটোর|88.987|24.413
চাঁপাইনবাবগঞ্জ|88.274|24.597|chapainawabganj
নেত্রকোণা|90.728|24.88|netrokona নেত্রকোনা
নীলফামারী|88.85|25.933
নোয়াখালী|91.099|22.869
পাবনা|89.236|24.005
পঞ্চগড়|88.557|26.337
পটুয়াখালী|90.331|22.36
পিরোজপুর|89.973|22.58
রাজবাড়ী|89.648|23.757
রাজশাহী|88.604|24.374
রাঙামাটি|92.203|22.65|রাঙ্গামাটি
রংপুর|89.25|25.745
সাতক্ষীরা|89.07|22.718
শরীয়তপুর|90.35|23.21
শেরপুর|90.018|25.02
সিরাজগঞ্জ|89.7|24.454
সুনামগঞ্জ|91.403|25.066
সিলেট|91.87|24.895
টাঙ্গাইল|89.917|24.25
ঠাকুরগাঁও|88.47|26.033`
  .split('\n')
  .map((s, i) => {
    const [name, x, y, alias = ''] = s.split('|')
    return {
      name,
      coords: [+x, +y],
      district: name,
      alias: boundaries.features[i].properties.shapeName + ' ' + alias,
    }
  })

export const attractions = `সাজেক ভ্যালি|sajek valley|92.292|23.382|54
শ্রীমঙ্গল|sreemangal srimangal tea garden চা বাগান সিলেট|91.729|24.306|35
সুন্দরবন|sundarbans করমজল|89.594|22.429|0
টাঙ্গুয়ার হাওর|tanguar haor|91.077|25.137|60
সেন্ট মার্টিন|saint martin সেন্টমার্টিন|92.325|20.627|11
জাফলং|jaflong|92.017|25.163|61
কুয়াকাটা|kuakata|90.12|21.817|50
কাপ্তাই লেক|kaptai lake|92.217|22.495|54
নীলগিরি|nilgiri|92.327|21.902|1
রাতারগুল|ratargul swamp forest|91.919|25.009|61
সাদাপাথর|bholaganj ভোলাগঞ্জ সাদা পাথর|91.753|25.176|61
বিছানাকান্দি|bichanakandi bisnakandi|91.884|25.169|61
লালাখাল|lalakhal|92.186|25.108|61
মালনীছড়া চা বাগান|malnicherra tea garden|91.862|24.917|61
লাউয়াছড়া|lawachara|91.798|24.329|35
মাধবকুণ্ড|madhabkunda waterfall|92.224|24.64|35
হামহাম জলপ্রপাত|ham ham waterfall|91.943|24.273|35
শিমুল বাগান|shimul bagan|91.24|25.184|60
নিলাদ্রি লেক|niladri tahirpur টেকেরঘাট|91.169|25.197|60
বাইক্কা বিল|baikka beel|91.698|24.388|35
সীতাকুণ্ড|sitakunda চন্দ্রনাথ পাহাড়|91.673|22.62|8
পতেঙ্গা সমুদ্রসৈকত|patenga beach|91.79|22.235|8
গুলিয়াখালী|guliakhali beach|91.638|22.617|8
বাঁশবাড়িয়া|banshbaria beach|91.68|22.53|8
খৈয়াছড়া ঝরনা|khoiyachora mirsharai|91.61|22.766|8
সন্দ্বীপ|sandwip|91.46|22.49|8
ইনানী বিচ|inani beach|92.045|21.224|11
হিমছড়ি|himchari|92.02|21.353|11
টেকনাফ|teknaf|92.298|20.863|11
মহেশখালী|moheshkhali|91.955|21.55|11
লাবণী পয়েন্ট|laboni beach|91.968|21.426|11
মেরিন ড্রাইভ|marine drive|92.137|21.073|11
ছেঁড়া দ্বীপ|chera dwip|92.339|20.581|11
নাফাখুম|nafakhum|92.508|21.72|1
থানচি|thanchi|92.43|21.81|1
বগা লেক|boga lake|92.47|21.98|1
নীলাচল|nilachal|92.21|22.176|1
মেঘলা|meghla|92.19|22.2|1
কেওক্রাডং|keokradong|92.515|21.95|1
আলুটিলা গুহা|alutila cave|91.947|23.09|25
রিছাং ঝরনা|richhang waterfall|91.93|23.084|25
ঝুলন্ত সেতু|hanging bridge|92.195|22.627|54
শুভলং ঝরনা|shubolong|92.289|22.721|54
সোনারগাঁও|sonargaon পানাম নগর panam|90.602|23.655|41
আহসান মঞ্জিল|ahsan manzil|90.406|23.708|12
লালবাগ কেল্লা|lalbagh fort|90.388|23.719|12
জাতীয় স্মৃতিসৌধ|savar সাভার|90.257|23.912|12
হাতিরঝিল|hatirjheel|90.414|23.752|12
মাওয়া ঘাট|mawa পদ্মা সেতু padma bridge|90.262|23.471|37
ভাওয়াল জাতীয় উদ্যান|bhawal|90.41|24.095|17
মহেরা জমিদার বাড়ি|mohera|90.043|24.16|62
নিকলী হাওর|nikli haor|90.957|24.33|27
বিরিশিরি|birishiri সুসং দুর্গাপুর|90.655|25.154|45
গজনী অবকাশ|gojni|90.07|25.229|58
ষাট গম্বুজ মসজিদ|shat gombuj mosque|89.742|22.675|0
মোংলা|mongla|89.592|22.49|0
কটকা|katka sundarban|89.77|21.855|0
হিরণ পয়েন্ট|hiron point|89.46|21.81|26
কেওড়া বাগান|keora|89.3|22.31|56
শিলাইদহ কুঠিবাড়ি|shilaidaha|89.22|23.92|29
পাহাড়পুর|paharpur সোমপুর বিহার|88.978|25.031|39
মহাস্থানগড়|mahasthangarh|89.343|24.961|5
পুঠিয়া রাজবাড়ী|puthia|88.834|24.376|53
কান্তজির মন্দির|kantajew temple|88.666|25.791|13
তেঁতুলিয়া|tetulia কাঞ্চনজঙ্ঘা|88.345|26.487|49
নিঝুম দ্বীপ|nijhum dwip|91.028|22.04|47
মনপুরা দ্বীপ|monpura|90.96|22.29|4
চর কুকরি মুকরি|char kukri mukri|90.648|21.956|4
ভাসমান পেয়ারা বাজার|floating guava market ভীমরুলি|90.177|22.684|22
ময়নামতি|mainamati শালবন বিহার|91.138|23.428|10`
  .split('\n')
  .map((s) => {
    const [name, alias, x, y, i] = s.split('|')
    return { name, alias, coords: [+x, +y], district: districts[+i].name }
  })
import locations from './localities.json' with { type: 'json' }
export const towns = locations.areas.map(([name, alias, x, y, i]) => ({
  name,
  alias,
  coords: [x, y],
  district: districts[i].name,
  local: true,
}))
const neighborhoods = `নিকেতন|Niketan|90.413|23.771
মহাখালী|Mohakhali|90.4|23.78
বনানী|Banani|90.406|23.793
গুলশান ১|Gulshan 1|90.416|23.78
গুলশান ২|Gulshan 2|90.415|23.793
বাড্ডা|Badda|90.426|23.78
রামপুরা|Rampura|90.422|23.762
ফার্মগেট|Farmgate|90.39|23.758
কারওয়ান বাজার|Karwan Bazar|90.393|23.751
তেজগাঁও|Tejgaon|90.403|23.765
কল্যাণপুর|Kallyanpur|90.36|23.778
মিরপুর ১০|Mirpur 10|90.369|23.807
মোহাম্মদপুর|Mohammadpur|90.359|23.759
ধানমন্ডি|Dhanmondi|90.374|23.745
শাহবাগ|Shahbag|90.396|23.739
মতিঝিল|Motijheel|90.421|23.733
পুরান ঢাকা|Old Dhaka|90.406|23.712
উত্তরা|Uttara|90.397|23.871
বিমানবন্দর|Airport|90.398|23.851
বসুন্ধরা|Bashundhara|90.433|23.817
আগারগাঁও|Agargaon|90.379|23.778
কমলাপুর|Kamalapur|90.426|23.732
কুড়িল|Kuril|90.421|23.821
মালিবাগ|Malibagh|90.413|23.748
কাকরাইল|Kakrail|90.408|23.737`
  .split('\n')
  .map((s) => {
    const [name, alias, x, y] = s.split('|')
    return { name, alias, coords: [+x, +y], district: 'ঢাকা', local: true }
  })
export const places = [...districts, ...attractions, ...neighborhoods, ...towns]

export const popular = [
  districts[11],
  ...attractions.slice(0, 5),
  districts[61],
  districts[1],
]
export const normal = (s) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’'\s-]/g, '')
export function search(s) {
  const key = normal(s)
  if (!key) return [...popular, ...places.filter((p) => !popular.includes(p))]
  const rank = (p) =>
    [p.name, ...p.alias.split(' ')].map(normal).includes(key)
      ? 0
      : normal(p.name).startsWith(key)
        ? 1
        : 2
  return places
    .filter((p) =>
      normal(p.name + ' ' + p.alias + ' ' + p.district).includes(key),
    )
    .sort((a, b) => rank(a) - rank(b))
}
export function atPoint(coords) {
  const nearby = places
    .map((p) => ({ ...p, km: distance(p.coords, coords) }))
    .sort((a, b) => a.km - b.km)[0]
  if (nearby.km < (nearby.local ? 0.65 : 1.2)) return nearby
  const i = boundaries.features.findIndex((f) =>
    booleanPointInPolygon(coords, f),
  )
  if (i === -1) return nearby.km < 8 ? nearby : null
  const district = districts[i].name
  return { name: district, coords, district, custom: true }
}
