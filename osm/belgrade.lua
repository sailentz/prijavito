-- osm2pgsql flex style: addresses, named streets and administrative
-- boundaries for Belgrade. Loaded into schema "osm_import", then copied into
-- the "osm" schema by import.sh.

local addresses = osm2pgsql.define_table({
    name = 'addresses',
    schema = 'osm_import',
    ids = { type = 'any', id_column = 'osm_id', type_column = 'osm_type' },
    columns = {
        { column = 'street', type = 'text', not_null = true },
        { column = 'street_latin', type = 'text' },
        { column = 'housenumber', type = 'text', not_null = true },
        { column = 'geom', type = 'point', projection = 4326, not_null = true },
    }
})

local streets = osm2pgsql.define_way_table('streets', {
    { column = 'name', type = 'text' },
    { column = 'name_latin', type = 'text' },
    { column = 'highway', type = 'text' },
    { column = 'geom', type = 'linestring', projection = 4326, not_null = true },
}, { schema = 'osm_import' })

local boundaries = osm2pgsql.define_relation_table('boundaries', {
    { column = 'name', type = 'text' },
    { column = 'name_latin', type = 'text' },
    { column = 'admin_level', type = 'int' },
    { column = 'geom', type = 'multipolygon', projection = 4326, not_null = true },
}, { schema = 'osm_import' })

-- Roads where cars park; excludes motorways, footways, tracks.
local street_types = {
    primary = true, secondary = true, tertiary = true, residential = true,
    unclassified = true, living_street = true, service = true, pedestrian = true,
    primary_link = true, secondary_link = true, tertiary_link = true, trunk = true,
}

local function address_tags(tags)
    if tags['addr:housenumber'] and tags['addr:street'] then
        return {
            street = tags['addr:street'],
            street_latin = tags['addr:street:sr-Latn'],
            housenumber = tags['addr:housenumber'],
        }
    end
    return nil
end

function osm2pgsql.process_node(object)
    local a = address_tags(object.tags)
    if a then
        a.geom = object:as_point()
        addresses:insert(a)
    end
end

function osm2pgsql.process_way(object)
    local tags = object.tags
    local a = address_tags(tags)
    if a and object.is_closed then
        a.geom = object:as_polygon():centroid()
        addresses:insert(a)
    end
    if tags.highway and street_types[tags.highway] and tags.name then
        streets:insert({
            name = tags.name,
            name_latin = tags['name:sr-Latn'],
            highway = tags.highway,
            geom = object:as_linestring(),
        })
    end
end

function osm2pgsql.process_relation(object)
    local tags = object.tags
    if tags.type == 'boundary' and tags.boundary == 'administrative' then
        local level = tonumber(tags.admin_level)
        if level and level >= 6 and level <= 9 then
            boundaries:insert({
                name = tags.name,
                name_latin = tags['name:sr-Latn'],
                admin_level = level,
                geom = object:as_multipolygon(),
            })
        end
    end
end
