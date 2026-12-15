package conf

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/spf13/viper"
)

// AdminSettingsFileName is stored inside DataFolder and holds options edited from the admin panel.
const AdminSettingsFileName = "admin-settings.json"

// adminExcludedKeys lists options that cannot be edited from the UI: they are needed before the file can be read, or
// editing them remotely could lock the administrator out of the server.
var adminExcludedKeys = map[string]bool{
	"configfile":            true,
	"datafolder":            true,
	"dbpath":                true,
	"address":               true,
	"port":                  true,
	"unixsocketperm":        true,
	"tlscert":               true,
	"tlskey":                true,
	"passwordencryptionkey": true,
	"logfile":               true,
	"enforcenonrootuser":    true,
	"basepath":              true,
	"basehost":              true,
	"basescheme":            true,
}

var adminSecretMarkers = []string{"secret", "password", "apikey", "key"}

// AdminSetting describes one editable option, for rendering the admin panel.
type AdminSetting struct {
	Key        string `json:"key"`
	Group      string `json:"group"`
	Type       string `json:"type"` // string, bool, int, float, duration, list
	Value      any    `json:"value"`
	Default    any    `json:"default"`
	Secret     bool   `json:"secret,omitempty"`
	Overridden bool   `json:"overridden"`
	// Locked is true when the option is set in the config file or an environment variable.
	Locked bool `json:"locked"`
}

var (
	adminMu       sync.Mutex
	adminDefaults = map[string]any{}
	adminApplied  = map[string]any{}
)

func adminSettingsPath() string {
	return filepath.Join(viper.GetString("datafolder"), AdminSettingsFileName)
}

func readAdminSettings() (map[string]any, error) {
	data, err := os.ReadFile(adminSettingsPath())
	if errors.Is(err, os.ErrNotExist) {
		return map[string]any{}, nil
	}
	if err != nil {
		return nil, err
	}
	out := map[string]any{}
	if err := json.Unmarshal(data, &out); err != nil {
		return nil, err
	}
	return out, nil
}

// applyAdminSettings overlays values saved from the admin panel. Options set explicitly in the
// config file or environment keep priority, so existing deployments behave as before.
func applyAdminSettings() {
	adminMu.Lock()
	defer adminMu.Unlock()
	adminApplied = map[string]any{}
	overrides, err := readAdminSettings()
	if err != nil {
		_, _ = fmt.Fprintln(os.Stderr, "WARN: could not read", adminSettingsPath()+":", err)
		return
	}
	known := adminKeyTypes()
	for key, val := range overrides {
		if _, ok := known[key]; !ok || adminExcludedKeys[key] || explicitlySet(key) {
			continue
		}
		adminDefaults[key] = viper.Get(key)
		viper.Set(key, val)
		adminApplied[key] = val
	}
}

type adminField struct {
	typ   string
	group string
	index []int
}

// adminKeyTypes maps every editable option key to its kind, derived from the Options struct.
func adminKeyTypes() map[string]adminField {
	out := map[string]adminField{}
	walkOptions(reflect.TypeFor[Options](), nil, nil, "", func(key string, typ string, group string, idx []int) {
		out[key] = adminField{typ: typ, group: group, index: idx}
	})
	return out
}

var (
	durationType = reflect.TypeFor[time.Duration]()
	dirType      = reflect.TypeFor[Dir]()
)

func walkOptions(t reflect.Type, prefix []string, idx []int, group string, fn func(key, typ, group string, idx []int)) {
	for i := range t.NumField() {
		f := t.Field(i)
		if !f.IsExported() || f.Tag.Get("conf") == "-" {
			continue
		}
		path := append(slices.Clone(prefix), strings.ToLower(f.Name))
		fieldIdx := append(slices.Clone(idx), i)
		key := strings.Join(path, ".")
		switch {
		case f.Type == durationType:
			fn(key, "duration", groupFor(group, f.Name, prefix), fieldIdx)
		case f.Type == dirType:
			fn(key, "string", groupFor(group, f.Name, prefix), fieldIdx)
		case f.Type.Kind() == reflect.Struct:
			walkOptions(f.Type, path, fieldIdx, f.Name, fn)
		case f.Type.Kind() == reflect.Bool:
			fn(key, "bool", groupFor(group, f.Name, prefix), fieldIdx)
		case f.Type.Kind() == reflect.String:
			fn(key, "string", groupFor(group, f.Name, prefix), fieldIdx)
		case f.Type.Kind() >= reflect.Int && f.Type.Kind() <= reflect.Uint64:
			fn(key, "int", groupFor(group, f.Name, prefix), fieldIdx)
		case f.Type.Kind() == reflect.Float64:
			fn(key, "float", groupFor(group, f.Name, prefix), fieldIdx)
		case f.Type.Kind() == reflect.Slice && f.Type.Elem().Kind() == reflect.String:
			fn(key, "list", groupFor(group, f.Name, prefix), fieldIdx)
		}
	}
}

func groupFor(group, name string, prefix []string) string {
	switch {
	case len(prefix) > 0:
		return group
	case strings.HasPrefix(name, "Dev"):
		return "Developer"
	case strings.HasPrefix(name, "UI") || strings.HasPrefix(name, "Default"):
		return "Interface"
	case strings.HasPrefix(name, "Enable"):
		return "Features"
	default:
		return "General"
	}
}

func isAdminSecret(key string) bool {
	last := key[strings.LastIndex(key, ".")+1:]
	for _, m := range adminSecretMarkers {
		if strings.Contains(last, m) {
			return true
		}
	}
	return false
}

// AdminSettings lists every editable option with its effective value.
func AdminSettings() []AdminSetting {
	adminMu.Lock()
	defer adminMu.Unlock()
	cur := reflect.ValueOf(current.Load()).Elem()
	var out []AdminSetting
	for key, f := range adminKeyTypes() {
		if adminExcludedKeys[key] {
			continue
		}
		s := AdminSetting{Key: key, Group: f.group, Type: f.typ, Secret: isAdminSecret(key)}
		s.Value = reflectValue(cur.FieldByIndex(f.index), f.typ)
		if _, ok := adminApplied[key]; ok {
			s.Overridden = true
			s.Default = formatAdminValue(adminDefaults[key], f.typ)
		} else {
			s.Default = s.Value
		}
		s.Locked = explicitlySet(key)
		if s.Secret {
			s.Value, s.Default = maskSecret(s.Value), maskSecret(s.Default)
		}
		out = append(out, s)
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].Group != out[j].Group {
			return out[i].Group < out[j].Group
		}
		return out[i].Key < out[j].Key
	})
	return out
}

func maskSecret(v any) any {
	if s, ok := v.(string); ok && s != "" {
		return "********"
	}
	return v
}

func reflectValue(v reflect.Value, typ string) any {
	switch typ {
	case "duration":
		return time.Duration(v.Int()).String()
	case "bool":
		return v.Bool()
	case "int":
		if v.CanInt() {
			return v.Int()
		}
		return int64(v.Uint())
	case "float":
		return v.Float()
	case "list":
		return strings.Join(v.Interface().([]string), ",")
	default:
		if v.Type() == dirType {
			return v.Interface().(Dir).String()
		}
		return v.String()
	}
}

func formatAdminValue(v any, typ string) any {
	switch typ {
	case "duration":
		if d, ok := v.(time.Duration); ok {
			return d.String()
		}
	case "list":
		if l, ok := v.([]string); ok {
			return strings.Join(l, ",")
		}
	}
	return v
}

// ErrAdminSettingLocked is returned when an option is fixed by the config file or environment.
var ErrAdminSettingLocked = errors.New("setting is defined in the config file or environment")

// SaveAdminSettings persists changes. A nil value removes the override. Masked secrets
// (all asterisks) are ignored so the UI can round-trip them without exposing the value.
func SaveAdminSettings(changes map[string]any) error {
	adminMu.Lock()
	defer adminMu.Unlock()
	saved, err := readAdminSettings()
	if err != nil {
		return err
	}
	known := adminKeyTypes()
	for key, val := range changes {
		key = strings.ToLower(key)
		f, ok := known[key]
		if !ok || adminExcludedKeys[key] {
			return fmt.Errorf("unknown or read-only setting %q", key)
		}
		if _, applied := adminApplied[key]; !applied && explicitlySet(key) {
			return fmt.Errorf("%s: %w", key, ErrAdminSettingLocked)
		}
		if val == nil {
			delete(saved, key)
			continue
		}
		if s, ok := val.(string); ok && isAdminSecret(key) && strings.Trim(s, "*") == "" && s != "" {
			continue
		}
		coerced, err := coerceAdminValue(val, f.typ)
		if err != nil {
			return fmt.Errorf("%s: %w", key, err)
		}
		saved[key] = coerced
	}
	data, err := json.MarshalIndent(saved, "", "  ")
	if err != nil {
		return err
	}
	path := adminSettingsPath()
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return err
	}
	tmp := path + ".tmp"
	if err := os.WriteFile(tmp, data, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, path)
}

func coerceAdminValue(val any, typ string) (any, error) {
	switch typ {
	case "bool":
		switch v := val.(type) {
		case bool:
			return v, nil
		case string:
			return strconv.ParseBool(v)
		}
	case "int":
		switch v := val.(type) {
		case float64:
			return int64(v), nil
		case string:
			return strconv.ParseInt(v, 10, 64)
		}
	case "float":
		switch v := val.(type) {
		case float64:
			return v, nil
		case string:
			return strconv.ParseFloat(v, 64)
		}
	case "duration":
		if v, ok := val.(string); ok {
			if _, err := time.ParseDuration(v); err != nil {
				return nil, err
			}
			return v, nil
		}
	case "list", "string":
		if v, ok := val.(string); ok {
			return v, nil
		}
	}
	return nil, fmt.Errorf("invalid value %v for type %s", val, typ)
}
